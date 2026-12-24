import axios from "axios";

const AUTH_BASE_URL = import.meta.env.VITE_AUTH_BASE_URL || "http://localhost:8080/api/v1/auth";
const TOKEN_KEY = "workdesk_token";
const USER_KEY = "workdesk_user";

const authClient = axios.create({
  baseURL: AUTH_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
});

const notifyAuthChanged = () => {
  window.dispatchEvent(new Event("workdesk-auth-changed"));
};

const storeSession = (data) => {
  if (data.token) {
    localStorage.setItem(TOKEN_KEY, data.token);
  }

  if (data.user) {
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  }

  notifyAuthChanged();
};

const getErrorMessage = (error) => {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }

  if (error.code === "ECONNABORTED") {
    return "The request timed out. Please try again.";
  }

  if (error.request) {
    return "Unable to reach the WorkDesk API. Make sure the backend server is running.";
  }

  return error.message || "Something went wrong.";
};

const handleApiError = (error) => {
  throw new Error(getErrorMessage(error));
};

const register = async (userData) => {
  try {
    const response = await authClient.post("/register", userData);
    return response.data;
  } catch (error) {
    return handleApiError(error);
  }
};

const login = async (credentials) => {
  try {
    const response = await authClient.post("/login", credentials);
    storeSession(response.data);
    return response.data;
  } catch (error) {
    return handleApiError(error);
  }
};

const asAdmin = () => ({ headers: { Authorization: `Bearer ${getToken()}` } });

const getPendingUsers = async () => {
  try {
    const response = await authClient.get("/pending", asAdmin());
    return response.data.data;
  } catch (error) {
    return handleApiError(error);
  }
};

const approveUser = async (id) => {
  try {
    await authClient.put(`/${id}/approve`, {}, asAdmin());
  } catch (error) {
    handleApiError(error);
  }
};

const logout = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  notifyAuthChanged();
};

const getToken = () => localStorage.getItem(TOKEN_KEY);

const getCurrentUser = () => {
  const storedUser = localStorage.getItem(USER_KEY);

  if (!storedUser) {
    return null;
  }

  try {
    return JSON.parse(storedUser);
  } catch (error) {
    logout();
    return null;
  }
};

const AuthService = {
  register,
  login,
  getPendingUsers,
  approveUser,
  logout,
  getCurrentUser,
  getToken,
};

export default AuthService;
