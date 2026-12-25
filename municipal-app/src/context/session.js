const tokenKey = 'staff_token';
const userKey = 'staff_user';
let current = null;

function valid(token, user) {
  return typeof token === 'string' && token.length > 0 &&
    typeof user?.id === 'string' && user.id.length > 0 &&
    ['head', 'officer'].includes(user.role) && typeof user.officeCode === 'string';
}

function clearStorage() {
  try {
    localStorage.removeItem(tokenKey);
    localStorage.removeItem(userKey);
  } catch {
    // Storage may be disabled in this browser.
  }
}

export function restoreSession() {
  current = null;
  try {
    const token = localStorage.getItem(tokenKey);
    const raw = localStorage.getItem(userKey);
    if (!token && !raw) return null;
    const user = JSON.parse(raw);
    if (valid(token, user)) current = { token, user };
    else clearStorage();
  } catch {
    clearStorage();
  }
  return current;
}

export function saveSession(token, user) {
  if (!valid(token, user)) throw new Error('Invalid login response');
  current = { token, user };
  try {
    localStorage.setItem(userKey, JSON.stringify(user));
    localStorage.setItem(tokenKey, token);
  } catch {
    // The active tab can still use the session when storage is full or blocked.
    clearStorage();
  }
  return current;
}

export function clearSession() {
  current = null;
  clearStorage();
}

export const sessionToken = () => current?.token;
export const isSessionKey = key => !key || key === tokenKey || key === userKey;
