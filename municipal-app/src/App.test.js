import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import API from './api/axios';
import ComplaintRow from './components/ComplaintRow';
import useAssignedComplaints from './context/useAssignedComplaints';
import DeptStatsTable from './components/DeptStatsTable';
import ResetPassword from './pages/ResetPassword';

const mockListeners = {};
const mockLogin = jest.fn();
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({ useNavigate: () => mockNavigate }), { virtual: true });
jest.mock('./context/AuthContext', () => ({
  useAuth: () => ({ isAuthenticated: true, user: { role: 'officer', mustResetPassword: true }, login: mockLogin })
}));
jest.mock('./api/axios', () => ({ get: jest.fn(), put: jest.fn() }));
jest.mock('./context/SocketContext', () => ({
  useRealtime: (event, handler) => { mockListeners[event] = handler; }
}));

const complaint = {
  _id: '123', title: 'Water supply disruption', status: 'open', category: 'water', severity: 'high',
  createdAt: new Date().toISOString(), aiMeta: { imageLabel: 'pothole', imageMatch: false }
};

function TestDashboard() {
  const { complaints, refresh } = useAssignedComplaints();
  return complaints.map(row => <ComplaintRow key={row._id} complaint={row} onStatusUpdated={refresh} />);
}

test('staff see complete assignments, mismatches, votes and status changes without a reload', async () => {
  API.get.mockResolvedValueOnce({ data: [] });
  render(<TestDashboard />);
  await waitFor(() => expect(API.get).toHaveBeenCalled());
  API.get.mockResolvedValue({ data: [complaint] });
  act(() => mockListeners['complaint:created']({ _id: '123' }));
  fireEvent.click(await screen.findByText(complaint.title));
  expect(screen.getByText(/Review department assignment/)).toBeInTheDocument();
  expect(screen.getByText(/high severity/)).toBeInTheDocument();
  API.get.mockResolvedValue({ data: [{ ...complaint, upvotes: ['a'], status: 'in-progress' }] });
  act(() => mockListeners['complaint:status']({ _id: '123' }));
  await waitFor(() => expect(screen.getByRole('combobox')).toHaveValue('in-progress'));
  expect(screen.getByText(/▲ 1/)).toBeInTheDocument();
  API.put.mockResolvedValue({});
  API.get.mockResolvedValue({ data: [{ ...complaint, status: 'resolved' }] });
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'resolved' } });
  expect(API.put).toHaveBeenCalledWith('/api/complaints/123/status', { status: 'resolved' });
  await waitFor(() => expect(screen.getByRole('combobox')).toHaveValue('resolved'));
});

test('department totals count both closed and resolved reports', () => {
  const WTR = { total: 3, open: 1, inProgress: 0, resolved: 1, closed: 1, resolutionRate: 67 };
  render(<DeptStatsTable stats={{ departments: { WTR } }} />);
  expect(screen.getByRole('row', { name: /WTR Water Supply 3 1 0 2 67%/ })).toBeInTheDocument();
});

test('a failed status change preserves the original selection and allows a retry', async () => {
  API.put.mockRejectedValueOnce(new Error('Disconnected'));
  const onStatusUpdated = jest.fn();
  render(<ComplaintRow complaint={complaint} onStatusUpdated={onStatusUpdated} />);
  const select = screen.getByRole('combobox');
  fireEvent.change(select, { target: { value: 'resolved' } });
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to update');
  expect(select).toHaveValue('open');
  expect(select).toBeEnabled();
  expect(onStatusUpdated).not.toHaveBeenCalled();
  API.put.mockResolvedValueOnce({});
  fireEvent.change(select, { target: { value: 'resolved' } });
  await waitFor(() => expect(onStatusUpdated).toHaveBeenCalledTimes(1));
  expect(screen.queryByRole('alert')).toBeNull();
});

test('officer reset rejects mismatches and starts a fresh session on success', async () => {
  API.put.mockClear().mockResolvedValue({ data: { token: 'new-session' } });
  render(<ResetPassword />);
  const change = (field, value) => fireEvent.change(screen.getByPlaceholderText(field), { target: { value } });
  change('Minimum 6 characters', 'updated-test');
  change('Re-enter your new password', 'mismatch');
  fireEvent.click(screen.getByText('Set New Password'));
  expect(screen.getByText('Passwords do not match.')).toBeInTheDocument();
  expect(API.put).not.toHaveBeenCalled();
  change('Re-enter your new password', 'updated-test');
  fireEvent.click(screen.getByText('Set New Password'));
  await waitFor(() => expect(mockLogin).toHaveBeenCalledWith('new-session', { role: 'officer', mustResetPassword: false }));
  expect(mockNavigate).toHaveBeenCalledWith('/officer-dashboard');
});
