import axios from 'axios';

const api = axios.create({
  baseURL: 'https://backendrecipes.reimii.com/api',
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  r => r,
  err => {
    console.error('[API ERROR]', err?.response?.status, err?.config?.url, err?.response?.data);
    return Promise.reject(err);
  }
);

export default api;
