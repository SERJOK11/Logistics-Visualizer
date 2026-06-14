import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const isAuthRoute = error.config?.url?.includes('/auth/login') ||
        error.config?.url?.includes('/auth/register');
      if (!isAuthRoute) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data)
};

export const shipmentsAPI = {
  getAll: (params) => api.get('/shipments', { params }),
  getById: (id) => api.get(`/shipments/${id}`),
  create: (data) => api.post('/shipments', data),
  update: (id, data) => api.put(`/shipments/${id}`, data),
  updateStatus: (id, status) => api.patch(`/shipments/${id}/status`, { status }),
  delete: (id) => api.delete(`/shipments/${id}`),
  getStatistics: () => api.get('/shipments/statistics'),
  getAvailable: () => api.get('/shipments/available'),
  publish: (id) => api.post(`/shipments/${id}/publish`),
  unpublish: (id) => api.post(`/shipments/${id}/unpublish`),
  // Take requests
  getTakeRequests: (shipmentId) => api.get(`/shipments/${shipmentId}/take-requests`),
  approveTakeRequest: (shipmentId, requestId) =>
    api.post(`/shipments/${shipmentId}/take-requests/${requestId}/approve`),
  rejectTakeRequest: (shipmentId, requestId) =>
    api.post(`/shipments/${shipmentId}/take-requests/${requestId}/reject`),
  submitTakeRequest: (shipmentId) =>
    api.post(`/shipments/${shipmentId}/take-requests`),
  getMyTakeRequests: () => api.get('/shipments/my-take-requests'),
  // Cancellation requests
  getCancellationRequests: (shipmentId) =>
    api.get(`/shipments/${shipmentId}/cancellation-requests`),
  submitCancellationRequest: (shipmentId, comment) =>
    api.post(`/shipments/${shipmentId}/cancellation-requests`, { comment })
};

export const reportsAPI = {
  exportToExcel: (params) => api.get('/reports/export', { params, responseType: 'blob' })
};

export const moderationAPI = {
  getDrivers: () => api.get('/moderation/drivers'),
  approveDriver: (id) => api.post(`/moderation/drivers/${id}/approve`),
  rejectDriver: (id, reason) => api.post(`/moderation/drivers/${id}/reject`, { reason })
};

export const cancellationsAPI = {
  getPending: () => api.get('/cancellations/pending'),
  approve: (requestId) => api.post(`/cancellations/${requestId}/approve`),
  reject: (requestId) => api.post(`/cancellations/${requestId}/reject`)
};

export default api;
