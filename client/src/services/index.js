import api from './api';

const unwrap = (p) => p.then((r) => r.data.data);
const unwrapFull = (p) => p.then((r) => r.data);

export const authApi = {
  login: (payload) => unwrap(api.post('/auth/login', payload)),
  register: (payload) => unwrap(api.post('/auth/register', payload)),
  me: () => unwrap(api.get('/auth/me')),
  updateProfile: (payload) => unwrap(api.put('/auth/me', payload)),
};

export const usersApi = {
  list: (params) => unwrapFull(api.get('/users', { params })),
  get: (id) => unwrap(api.get(`/users/${id}`)),
  create: (payload) => unwrap(api.post('/users', payload)),
  update: (id, payload) => unwrap(api.put(`/users/${id}`, payload)),
  remove: (id) => unwrap(api.delete(`/users/${id}`)),
  departments: () => unwrap(api.get('/users/departments')),
};

export const clientsApi = {
  list: (params) => unwrapFull(api.get('/clients', { params })),
  get: (id) => unwrap(api.get(`/clients/${id}`)),
  create: (payload) => unwrap(api.post('/clients', payload)),
  update: (id, payload) => unwrap(api.put(`/clients/${id}`, payload)),
  remove: (id) => unwrap(api.delete(`/clients/${id}`)),
  industries: () => unwrap(api.get('/clients/industries')),
};

export const projectsApi = {
  list: (params) => unwrapFull(api.get('/projects', { params })),
  get: (id) => unwrap(api.get(`/projects/${id}`)),
  create: (payload) => unwrap(api.post('/projects', payload)),
  update: (id, payload) => unwrap(api.put(`/projects/${id}`, payload)),
  remove: (id) => unwrap(api.delete(`/projects/${id}`)),
  addMember: (id, payload) => unwrap(api.post(`/projects/${id}/members`, payload)),
  removeMember: (id, userId) => unwrap(api.delete(`/projects/${id}/members/${userId}`)),
};

export const tasksApi = {
  list: (params) => unwrapFull(api.get('/tasks', { params })),
  get: (id) => unwrap(api.get(`/tasks/${id}`)),
  create: (payload) => unwrap(api.post('/tasks', payload)),
  update: (id, payload) => unwrap(api.put(`/tasks/${id}`, payload)),
  remove: (id) => unwrap(api.delete(`/tasks/${id}`)),
};

export const invoicesApi = {
  list: (params) => unwrapFull(api.get('/invoices', { params })),
  get: (id) => unwrap(api.get(`/invoices/${id}`)),
  create: (payload) => unwrap(api.post('/invoices', payload)),
  update: (id, payload) => unwrap(api.put(`/invoices/${id}`, payload)),
  remove: (id) => unwrap(api.delete(`/invoices/${id}`)),
  nextNumber: () => unwrap(api.get('/invoices/next-number')),
  payments: (id) => unwrap(api.get(`/invoices/${id}/payments`)),
  recordPayment: (id, payload) => unwrap(api.post(`/invoices/${id}/payments`, payload)),
};

export const notesApi = {
  list: (params) => unwrap(api.get('/notes', { params })),
  create: (payload) => unwrap(api.post('/notes', payload)),
  remove: (id) => unwrap(api.delete(`/notes/${id}`)),
};

export const notificationsApi = {
  list: (params) => unwrapFull(api.get('/notifications', { params })),
  markRead: (id) => unwrap(api.put(`/notifications/${id}/read`)),
  markAllRead: () => unwrap(api.put('/notifications/read-all')),
};

export const activitiesApi = {
  list: (params) => unwrapFull(api.get('/activities', { params })),
};

export const dashboardApi = {
  stats: () => unwrap(api.get('/dashboard/stats')),
  revenue: () => unwrap(api.get('/dashboard/revenue')),
  projects: () => unwrap(api.get('/dashboard/projects')),
  tasks: () => unwrap(api.get('/dashboard/tasks')),
  overview: () => unwrap(api.get('/dashboard/overview')),
};

export const calendarApi = {
  events: (params) => unwrap(api.get('/calendar', { params })),
};
