import api from './api';

export async function getAdminDashboard() {
  const response = await api.get('/admin/dashboard');
  return response.data;
}

export async function getAdminBooks(params = {}) {
  const response = await api.get('/admin/books', { params });
  return response.data;
}

export async function createAdminBook(formData) {
  const response = await api.post('/admin/books', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 300000,
  });
  return response.data;
}

export async function updateAdminBook(id, formData) {
  const response = await api.put(`/admin/books/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 300000,
  });
  return response.data;
}

export async function updateAdminBookStatus(id, status) {
  const response = await api.patch(`/admin/books/${id}/status`, { status });
  return response.data;
}

export async function deleteAdminBook(id) {
  const response = await api.delete(`/admin/books/${id}`);
  return response.data;
}

export async function upsertBookEdition(bookId, language, file) {
  const fd = new FormData();
  fd.append('language', language);
  fd.append('pdf', file);
  const response = await api.post(`/admin/books/${bookId}/editions`, fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 300000,
  });
  return response.data;
}

export async function removeBookEdition(bookId, language) {
  const response = await api.delete(`/admin/books/${bookId}/editions/${language}`);
  return response.data;
}

export async function getAdminCategories() {
  const response = await api.get('/admin/categories');
  return response.data;
}

export async function createAdminCategory(payload) {
  const response = await api.post('/admin/categories', payload);
  return response.data;
}

export async function updateAdminCategory(id, payload) {
  const response = await api.put(`/admin/categories/${id}`, payload);
  return response.data;
}

export async function deleteAdminCategory(id) {
  const response = await api.delete(`/admin/categories/${id}`);
  return response.data;
}

export async function getAdminReaders(params = {}) {
  const response = await api.get('/admin/readers', { params });
  return response.data;
}

export async function getAdminReaderDetail(id) {
  const response = await api.get(`/admin/readers/${id}`);
  return response.data;
}

export async function updateAdminReaderStatus(id, status) {
  const response = await api.patch(`/admin/readers/${id}/status`, { status });
  return response.data;
}

export async function getAdminReviews(params = {}) {
  const response = await api.get('/admin/reviews', { params });
  return response.data;
}

export async function updateAdminReviewStatus(id, status) {
  const response = await api.patch(`/admin/reviews/${id}`, { status });
  return response.data;
}

export async function deleteAdminReview(id) {
  const response = await api.delete(`/admin/reviews/${id}`);
  return response.data;
}

export async function getAdminEnquiries(params = {}) {
  const response = await api.get('/admin/enquiries', { params });
  return response.data;
}

export async function updateAdminEnquiryStatus(id, status) {
  const response = await api.patch(`/admin/enquiries/${id}`, { status });
  return response.data;
}

export async function deleteAdminEnquiry(id) {
  const response = await api.delete(`/admin/enquiries/${id}`);
  return response.data;
}

export async function getAdminCeremony() {
  const response = await api.get('/admin/ceremony');
  return response.data;
}

export async function updateAdminCeremony(formData) {
  const response = await api.put('/admin/ceremony', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 90000,
  });
  return response.data;
}

export async function cutCeremonyRibbonApi() {
  const response = await api.post('/admin/ceremony/cut-ribbon');
  return response.data;
}

export async function resetCeremonyRibbonApi() {
  const response = await api.post('/admin/ceremony/reset-ribbon');
  return response.data;
}
