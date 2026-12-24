import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import API from './api/axios';
import ComplaintRow from './components/ComplaintRow';
import useAssignedComplaints from './context/useAssignedComplaints';

const mockListeners = {};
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
