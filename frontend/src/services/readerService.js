import api from './api';

export function resolveBackendDownloadUrl(downloadPath) {
  const base = api.defaults.baseURL || '/api';
  if (base.startsWith('http')) {
    const origin = base.replace(/\/api\/?$/, '');
    return `${origin}${downloadPath}`;
  }
  return downloadPath;
}

export async function requestBookDownload(bookId, language) {
  const response = await api.post(`/books/${bookId}/download`, { language });
  return response.data;
}

export async function likeBookApi(bookId) {
  const response = await api.post(`/books/${bookId}/like`);
  return response.data;
}

export async function unlikeBookApi(bookId) {
  const response = await api.delete(`/books/${bookId}/like`);
  return response.data;
}

export async function getBookReviews(bookId, page = 1) {
  const response = await api.get(`/books/${bookId}/reviews`, {
    params: { page, limit: 8 },
  });
  return response.data;
}

export async function createBookReviewApi(bookId, payload) {
  const response = await api.post(`/books/${bookId}/reviews`, payload);
  return response.data;
}

export async function updateReviewApi(reviewId, payload) {
  const response = await api.put(`/reviews/${reviewId}`, payload);
  return response.data;
}

export async function deleteReviewApi(reviewId) {
  const response = await api.delete(`/reviews/${reviewId}`);
  return response.data;
}

export async function getReaderProfileApi() {
  const response = await api.get('/reader/profile');
  return response.data;
}

export async function updateReaderProfileApi(payload) {
  const response = await api.put('/reader/profile', payload);
  return response.data;
}

export async function getReaderDownloadsApi(page = 1) {
  const response = await api.get('/reader/downloads', {
    params: { page, limit: 15 },
  });
  return response.data;
}

export async function getReaderReviewsApi() {
  const response = await api.get('/reader/reviews');
  return response.data;
}

export async function getReaderLikesApi() {
  const response = await api.get('/reader/likes');
  return response.data;
}
