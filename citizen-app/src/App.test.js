import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import i18n from './i18n';
import API from './api/axios';
import ComplaintForm from './components/ComplaintForm';
import LanguageSwitcher from './components/LanguageSwitcher';
import Dashboard from './pages/Dashboard';

const mockListeners = {};
jest.mock('./api/axios', () => ({ get: jest.fn(), post: jest.fn(), put: jest.fn() }));
jest.mock('./context/SocketContext', () => ({
  useRealtime: (event, listener) => { mockListeners[event] = listener; }
}));
jest.mock('./context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'owner' }, isAuthenticated: true, loading: false })
}));
jest.mock('react-router-dom', () => ({ useNavigate: () => jest.fn() }), { virtual: true });

const prediction = { category: 'water', assignedOfficeCode: 'KA-MYS-HUN-WTR', source: 'gemini', severity: 'high' };
const report = {
  _id: '123', title: 'Broken pipe', status: 'open', city: 'Hunsur', description: 'Burst by the market',
  upvoteCount: 3, distanceMeters: 60, createdAt: new Date().toISOString(), ...prediction
};

beforeEach(async () => {
  await i18n.changeLanguage('en');
  jest.clearAllMocks();
  API.post.mockImplementation(async url => {
    if (url === '/api/ai/classify') return { data: prediction };
    if (url === '/api/complaints/similar') return { data: { matches: [] } };
    if (url === '/api/ai/analyze-image') return { data: { isCivicIssue: true, category: 'roads', label: 'pothole' } };
    return { data: { assignedOfficeCode: prediction.assignedOfficeCode } };
  });
});

function fillReport() {
  fireEvent.change(screen.getByRole('textbox', { name: /Description/ }), { target: { value: 'Pipe burst near market' } });
  fireEvent.change(screen.getByLabelText(/District/), { target: { value: 'Mysore' } });
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Hunsur' } });
}

test('automatic routing submits without a title, category or client severity', async () => {
  const onSuccess = jest.fn();
  render(<ComplaintForm onSuccess={onSuccess} />);
  fillReport();
  const button = await screen.findByRole('button', { name: 'Submit Complaint' }, { timeout: 3000 });
  expect(screen.getByText(/KA-MYS-HUN-WTR/)).toBeInTheDocument();
  fireEvent.click(button);
  await waitFor(() => expect(onSuccess).toHaveBeenCalledWith('KA-MYS-HUN-WTR'));
  const body = API.post.mock.calls.find(([url]) => url === '/api/complaints')[1];
  expect(body.has('category')).toBe(false);
  expect(body.has('severity')).toBe(false);
});

test('a duplicate can be upvoted without creating a second report', async () => {
  const onUpvoted = jest.fn();
  API.post.mockImplementation(async url => ({
    data: url.endsWith('similar') ? { matches: [report] } : prediction
  }));
  API.put.mockResolvedValue({ data: { count: 4 } });
  render(<ComplaintForm onUpvoted={onUpvoted} />);
  fillReport();
  fireEvent.click(await screen.findByText('Upvote this instead', {}, { timeout: 3000 }));
  await waitFor(() => expect(onUpvoted).toHaveBeenCalledWith('123'));
  expect(API.put).toHaveBeenCalledWith('/api/complaints/123/upvote');
  expect(API.post.mock.calls.some(([url]) => url === '/api/complaints')).toBe(false);
});

test('late predictions cannot overwrite a revised report', async () => {
  let resolveFirst;
  API.post.mockImplementationOnce(() => new Promise(resolve => { resolveFirst = resolve; }));
  render(<ComplaintForm />);
  const field = screen.getByRole('textbox', { name: /Description/ });
  fireEvent.change(field, { target: { value: 'Pothole' } });
  await waitFor(() => expect(API.post).toHaveBeenCalled(), { timeout: 2000 });
  fireEvent.change(field, { target: { value: 'Broken water pipe' } });
  expect(await screen.findByText(/KA-MYS-HUN-WTR/, {}, { timeout: 2000 })).toBeInTheDocument();
  await act(async () => resolveFirst({ data: { ...prediction, category: 'roads', assignedOfficeCode: 'KA-MYS-HUN-RDS' } }));
  expect(screen.queryByText(/KA-MYS-HUN-RDS/)).not.toBeInTheDocument();
});

test('a photo mismatch offers a manual correction and never submits client AI metadata', async () => {
  URL.createObjectURL = jest.fn(() => 'blob:photo');
  URL.revokeObjectURL = jest.fn();
  const onSuccess = jest.fn();
  render(<ComplaintForm onSuccess={onSuccess} />);
  fillReport();
  const file = new File(['test'], 'road.png', { type: 'image/png' });
  fireEvent.change(screen.getByLabelText(/Image/), { target: { files: [file] } });
  fireEvent.click(await screen.findByText('Use Roads & Potholes', {}, { timeout: 3000 }));
  expect(screen.getByText('The photo matches the department.')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Submit Complaint'));
  await waitFor(() => expect(onSuccess).toHaveBeenCalled());
  const body = API.post.mock.calls.find(([url]) => url === '/api/complaints')[1];
  expect(body.get('category')).toBe('roads');
  expect(body.has('imageMatch')).toBe(false);
});

test('speech follows the selected language, preserves final text and reports denied access', async () => {
  let session;
  window.webkitSpeechRecognition = class {
    start() { session = this; }
    abort() {}
  };
  render(<><LanguageSwitcher /><ComplaintForm /></>);
  for (const [language, label, transcript] of [['kn', 'ಕನ್ನಡ', 'ನೀರಿನ ಸಮಸ್ಯೆ'], ['hi', 'हिन्दी', 'पानी'], ['en', 'EN', 'leak']]) {
    fireEvent.click(screen.getByText(label));
    await waitFor(() => expect(document.documentElement.lang).toBe(language));
    const start = i18n.t('voice.start') + ' · ' + i18n.t('form.description');
    fireEvent.click(screen.getByLabelText(start));
    expect(session.lang).toBe(language + '-IN');
    act(() => {
      session.onresult({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript } }] });
      session.onend();
    });
  }
  expect(screen.getByRole('textbox', { name: /Description/ })).toHaveValue('ನೀರಿನ ಸಮಸ್ಯೆ पानी leak');
  fireEvent.click(screen.getByLabelText('Start voice input · Description'));
  act(() => { session.onerror(); session.onend(); });
  expect(screen.getByRole('alert')).toHaveTextContent(i18n.t('voice.error'));
  delete window.webkitSpeechRecognition;
});

test('citizen dashboard updates the active report on a status event', async () => {
  API.get.mockResolvedValue({ data: [report] });
  render(<Dashboard />);
  fireEvent.click(screen.getByText(/My Complaints/));
  expect(await screen.findByText('Open')).toBeInTheDocument();
  const resolved = { ...report, status: 'resolved' };
  API.get.mockResolvedValue({ data: [resolved] });
  act(() => mockListeners['complaint:status'](resolved));
  expect(await screen.findByText('Resolved')).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('Broken pipe');
});
