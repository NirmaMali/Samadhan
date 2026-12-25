import { clearSession, restoreSession, saveSession, sessionToken } from './session';

const user = { id: 'demo', role: 'officer', officeCode: 'KA-MYS-HUN-RDS' };

afterEach(() => {
  jest.restoreAllMocks();
  clearSession();
});

test('malformed or partial saved sessions are cleared without crashing the portal', () => {
  localStorage.setItem('staff_token', 'old');
  localStorage.setItem('staff_user', '{');
  expect(restoreSession()).toBeNull();
  expect(localStorage.getItem('staff_token')).toBeNull();
  localStorage.setItem('staff_token', 'partial');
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
