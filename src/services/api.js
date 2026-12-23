import axios from "axios";
import { clearStoredUser } from "../utils/authStorage.js";

const TOKEN_STORAGE_KEY = "token";

export const api = axios.create({
  baseURL: "https://backend-sma.ojttracker.workers.dev",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || "";
    const isAuthRequest =
      requestUrl.includes("/api/auth/login") ||
      requestUrl.includes("/api/auth/register");

    const hadAuthHeader = Boolean(error?.config?.headers?.Authorization);

    if (status === 401 && !isAuthRequest && hadAuthHeader) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem("user");
      clearStoredUser();
      window.dispatchEvent(new Event("auth:expired"));
    }

    return Promise.reject(error);
  }
);

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

function createCrudMethods(basePath) {
  return {
    list: (params) => api.get(basePath, { params }).then((res) => res.data),
    getById: (id) => api.get(`${basePath}/${id}`).then((res) => res.data),
    create: (payload) => api.post(basePath, payload).then((res) => res.data),
    update: (id, payload) => api.put(`${basePath}/${id}`, payload).then((res) => res.data),
    patch: (id, payload) => api.patch(`${basePath}/${id}`, payload).then((res) => res.data),
    remove: (id) => api.delete(`${basePath}/${id}`).then((res) => res.data),
  };
}

export const checkHealth = () => api.get("/api/health").then((res) => res.data);

export const register = async (payload) => {
  const { data } = await api.post("/api/auth/register", payload);
  if (data?.token) {
    setAuthToken(data.token);
  }
  return data;
};

export const login = async (credentials) => {
  const { data } = await api.post("/api/auth/login", credentials);
  if (data?.token) {
    setAuthToken(data.token);
  }
  return data;
};

export const logout = () => setAuthToken(null);
export const deleteAccount = () => api.delete("/api/auth/me").then((res) => res.data);
export const tasksApi = createCrudMethods("/api/tasks");
export const studentsApi = createCrudMethods("/api/students");
export const usersApi = {
  listMembers: () => api.get("/api/users", { params: { role: "member" } }).then((res) => res.data),
};
export const dailyTasksApi = {
  ...createCrudMethods("/api/daily-tasks"),
  submitFeedback: (id, feedback) =>
    api.put(`/api/daily-tasks/${id}/feedback`, { feedback }).then((res) => res.data),
};
const baseAchievementsApi = createCrudMethods("/api/achievements");

export const achievementsApi = {
  ...baseAchievementsApi,
  list: (studentId) =>
    baseAchievementsApi.list(studentId ? { studentId } : undefined),
};

export const studentAchievementsApi = {
  list: (studentId) => createCrudMethods(`/api/students/${studentId}/achievements`).list(),
  getById: (studentId, id) =>
    createCrudMethods(`/api/students/${studentId}/achievements`).getById(id),
  create: (studentId, payload) =>
    createCrudMethods(`/api/students/${studentId}/achievements`).create(payload),
  update: (studentId, id, payload) =>
    createCrudMethods(`/api/students/${studentId}/achievements`).update(id, payload),
  patch: (studentId, id, payload) =>
    createCrudMethods(`/api/students/${studentId}/achievements`).patch(id, payload),
  remove: (studentId, id) =>
    createCrudMethods(`/api/students/${studentId}/achievements`).remove(id),
};

export default api;
