import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:4000/api",
});

// Attach token automatically
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Error interceptor for better error handling
API.interceptors.response.use(
  (res) => res,
  (err) => {
    console.error("API Error:", err.response?.data || err.message);
    return Promise.reject(err);
  }
);

export const api = {
  get: (url) => API.get(url).then((res) => res.data),
  post: (url, data) => API.post(url, data).then((res) => res.data),
  patch: (url, data) => API.patch(url, data).then((res) => res.data),
  delete: (url) => API.delete(url).then((res) => res.data),
};
