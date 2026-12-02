import api from './api';

export async function fetchCurrentUser() {
  const response = await api.get('/auth/me');
  return response.data;
}

export async function registerReaderApi(payload) {
  const response = await api.post('/auth/register', payload);
  return response.data;
}

export async function loginReaderApi(payload) {
  const response = await api.post('/auth/login', payload);
  return response.data;
}

export async function logoutApi(role = 'reader') {
  const endpoint = role === 'admin' ? '/admin/logout' : '/auth/logout';
  const response = await api.post(endpoint);
  return response.data;
}

export async function loginAdminApi(payload) {
  const response = await api.post('/admin/login', payload);
  return response.data;
}

export async function changePasswordApi(payload) {
  const response = await api.post('/auth/change-password', payload);
  return response.data;
}
