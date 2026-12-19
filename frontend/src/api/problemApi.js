import axiosClient from './axiosClient';

export const fetchProblems = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value != null)
  );
  const { data } = await axiosClient.get('/problems', { params: cleanParams });
  return data;
};

export const fetchProblemStats = async () => {
  const { data } = await axiosClient.get('/problems/stats');
  return data;
};

export const fetchProblemById = async (id) => {
  const { data } = await axiosClient.get(`/problems/${id}`);
  return data;
};

export const createProblem = async (payload, photoFile) => {
  if (photoFile) {
    // Single request: text fields + before photo together (multipart/form-data).
    const formData = new FormData();
    formData.append('title', payload.title);
    formData.append('category', payload.category);
    formData.append('description', payload.description);
    formData.append('photo', photoFile);
    const { data } = await axiosClient.post('/problems', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  }
  const { data } = await axiosClient.post('/problems', payload);
  return data;
};

export const updateProblem = async (id, payload) => {
  const { data } = await axiosClient.put(`/problems/${id}`, payload);
  return data;
};

export const updateProblemStatus = async (id, payload) => {
  const { data } = await axiosClient.patch(`/problems/${id}/status`, payload);
  return data;
};

export const updateProblemPriority = async (id, priority) => {
  const { data } = await axiosClient.patch(`/problems/${id}/priority`, {
    priority,
  });
  return data;
};

export const updateResolutionNotes = async (id, resolutionNotes) => {
  const { data } = await axiosClient.patch(`/problems/${id}/resolution`, {
    resolutionNotes,
  });
  return data;
};

export const deleteProblem = async (id) => {
  const { data } = await axiosClient.delete(`/problems/${id}`);
  return data;
};

export const uploadBeforePhoto = async (id, file) => {
  const formData = new FormData();
  formData.append('photo', file);
  const { data } = await axiosClient.post(`/problems/${id}/photos/before`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};

export const uploadAfterPhoto = async (id, file) => {
  const formData = new FormData();
  formData.append('photo', file);
  const { data } = await axiosClient.post(`/problems/${id}/photos/after`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};

/**
 * Fetch a stored photo as a blob THROUGH the authenticated axios client so
 * the JWT travels in the Authorization header (img tags cannot send one),
 * then hand back an object URL usable as an <img src>.
 * Handles both URL shapes that exist in the database:
 *   - new:  /api/problems/:id/photos/before|after  (ticket-scoped endpoint)
 *   - old:  /uploads/<folder>/<filename>            (compat endpoint)
 */
export const fetchPhotoObjectUrl = async (url) => {
  if (!url) return '';

  if (url.startsWith('/api/')) {
    const response = await axiosClient.get(
      url.slice('/api'.length),
      { responseType: 'blob' }
    );
    return URL.createObjectURL(response.data);
  }

  // Legacy "/uploads/..." path — same origin, still proxied to the backend
  // by the Vite dev server, and authorized via the axios JWT interceptor.
  const response = await axiosClient.get(url, {
    baseURL: '',
    responseType: 'blob',
  });
  return URL.createObjectURL(response.data);
};
