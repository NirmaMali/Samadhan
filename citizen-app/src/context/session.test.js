import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AuthProvider } from './AuthContext';
import API from '../api/axios';
import Login from '../pages/Login';
import i18n from '../i18n';
import { clearSession, restoreSession, saveSession, sessionToken } from './session';

const user = { id: 'demo' };
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({ useNavigate: () => mockNavigate }), { virtual: true });
jest.mock('../api/axios', () => ({ post: jest.fn() }));

afterEach(() => {
  jest.restoreAllMocks();
  clearSession();
});

test('malformed or partial saved sessions are cleared without crashing the portal', () => {
  localStorage.setItem('citizen_token', 'old');
  localStorage.setItem('citizen_user', '{');
  expect(restoreSession()).toBeNull();
  expect(localStorage.getItem('citizen_token')).toBeNull();
  localStorage.setItem('citizen_token', 'partial');
  expect(restoreSession()).toBeNull();
  expect(sessionToken()).toBeUndefined();
  expect(() => saveSession('token', {})).toThrow();
});

test('login survives reloading and logout clears both credentials', () => {
  saveSession('active', user);
  expect(restoreSession()).toEqual({ token: 'active', user });
  clearSession();
  expect(restoreSession()).toBeNull();
});

test('a browser blocking persistent storage can use a session in memory', () => {
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
  saveSession('temporary', user);
  expect(sessionToken()).toBe('temporary');
  clearSession();
  expect(sessionToken()).toBeUndefined();
});

test('mock OTP submission can recover from an outage and reopen the requested feed', async () => {
  window.history.replaceState({}, '', '/login?tab=public');
  try {
    API.post.mockResolvedValueOnce({ data: { otp: '123456' } })
      .mockRejectedValueOnce({ response: { status: 503 } })
      .mockResolvedValueOnce({ data: { token: 'signed-in', citizen: user } });
    render(<AuthProvider><Login /></AuthProvider>);
    const edit = (key, value) => fireEvent.change(screen.getByPlaceholderText(i18n.t(key)), { target: { value } });
    edit('login.phonePlaceholder', '0000000000');
    fireEvent.click(screen.getByText(i18n.t('login.sendOtp')));
    await screen.findByPlaceholderText(i18n.t('login.otpPlaceholder'));
    edit('login.otpPlaceholder', '123456');
    fireEvent.click(screen.getByText(i18n.t('login.verifyOtp')));
    expect(await screen.findByText(i18n.t('login.loginFailed'))).toBeInTheDocument();
    expect(sessionToken()).toBeUndefined();
    fireEvent.click(screen.getByText(i18n.t('login.verifyOtp')));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/dashboard?tab=public', { replace: true }));
    expect(restoreSession()).toEqual({ token: 'signed-in', user });
  } finally {
    window.history.replaceState({}, '', '/');
  }
});
