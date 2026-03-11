import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const axiosInstance = axios.create({
  baseURL: API_BASE,
});

const getAccessToken = () => localStorage.getItem('access');
const getRefreshToken = () => localStorage.getItem('refresh');
const setTokens = (access, refresh) => {
  if (access) localStorage.setItem('access', access);
  if (refresh) localStorage.setItem('refresh', refresh);
};
const clearTokens = () => {
  localStorage.removeItem('access');
  localStorage.removeItem('refresh');
};

axiosInstance.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (err) => Promise.reject(err)
);

let refreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => (token ? prom.resolve(token) : prom.reject(error)));
  failedQueue = [];
};

axiosInstance.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status !== 401 || original._retry) {
      return Promise.reject(err);
    }
    if (refreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then((token) => {
          original.headers.Authorization = `Bearer ${token}`;
          return axiosInstance(original);
        })
        .catch((e) => Promise.reject(e));
    }
    original._retry = true;
    refreshing = true;
    const refresh = getRefreshToken();
    if (!refresh) {
      clearTokens();
      processQueue(err, null);
      refreshing = false;
      window.dispatchEvent(new Event('auth:logout'));
      return Promise.reject(err);
    }
    try {
      const { data } = await axios.post(`${API_BASE}/auth/token/refresh/`, { refresh });
      setTokens(data.access, data.refresh);
      processQueue(null, data.access);
      original.headers.Authorization = `Bearer ${data.access}`;
      return axiosInstance(original);
    } catch (e) {
      processQueue(e, null);
      clearTokens();
      window.dispatchEvent(new Event('auth:logout'));
      return Promise.reject(e);
    } finally {
      refreshing = false;
    }
  }
);

export { axiosInstance, getAccessToken, getRefreshToken, setTokens, clearTokens };
export default axiosInstance;
