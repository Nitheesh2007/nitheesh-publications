import api from './api';

export async function getPublishedBooks(params = {}) {
  const response = await api.get('/books', { params });
  return response.data;
}

export async function getFeaturedBooks() {
  const response = await api.get('/books/featured');
  return response.data;
}

export async function getBookDetail(idOrSlug) {
  const response = await api.get(`/books/${idOrSlug}`);
  return response.data;
}

export async function getPublicCategories() {
  const response = await api.get('/categories');
  return response.data;
}

export async function getPublicStats() {
  const response = await api.get('/public/stats');
  return response.data;
}

export async function getPublicCeremony() {
  const response = await api.get('/public/ceremony');
  return response.data;
}

export async function sendPresenceHeartbeat(sessionId) {
  const response = await api.post('/public/heartbeat', { sessionId });
  return response.data;
}

export async function submitEnquiryApi(payload) {
  const response = await api.post('/enquiries', payload);
  return response.data;
}
