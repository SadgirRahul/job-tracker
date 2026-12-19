import api from './client'

// `signal` lets the caller cancel a request whose answer is no longer needed.
export const fetchApplications = (filters, signal) =>
  api.get('/applications', { params: filters, signal }).then((res) => res.data)

export const fetchStats = (signal) => api.get('/applications/stats', { signal }).then((res) => res.data)

export const createApplication = (details) => api.post('/applications', details).then((res) => res.data)

export const updateApplication = (id, changes) =>
  api.patch(`/applications/${id}`, changes).then((res) => res.data)

export const deleteApplication = (id) => api.delete(`/applications/${id}`)
