import axios from 'axios';
import { clearSession, sessionToken } from '../context/session';

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000',
  timeout: 30000
});

API.interceptors.request.use(config => {
  const token = sessionToken();
  if (token && !config.url?.startsWith('/api/auth/')) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

API.interceptors.response.use(
  response => response,
  error => {
    // An old request may finish after a password reset or a new sign-in.
    const token = sessionToken();
    if (error.response?.status === 401 && token && error.config?.headers?.Authorization === `Bearer ${token}`) {
      clearSession();
      window.location.replace('/login');
    }
    return Promise.reject(error);
  }
);

export default API;
