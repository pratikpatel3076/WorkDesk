import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api/v1/requests";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("workdesk_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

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

const createRequest = async (requestData) => {
  try {
    const response = await apiClient.post("/", requestData);
    return response.data;
  } catch (error) {
    return handleApiError(error);
  }
};

const getAllRequests = async () => {
  try {
    const response = await apiClient.get("/");
    return response.data;
  } catch (error) {
    return handleApiError(error);
  }
};

const getRequestById = async (id) => {
  try {
    const response = await apiClient.get(`/${id}`);
    return response.data;
  } catch (error) {
    return handleApiError(error);
  }
};

const updateRequest = async (id, requestData) => {
  try {
    const response = await apiClient.put(`/${id}`, requestData);
    return response.data;
  } catch (error) {
    return handleApiError(error);
  }
};

const deleteRequest = async (id) => {
  try {
    const response = await apiClient.delete(`/${id}`);
    return response.data;
  } catch (error) {
    return handleApiError(error);
  }
};

const RequestService = {
  createRequest,
  getAllRequests,
  getRequestById,
  updateRequest,
  deleteRequest,
};

export default RequestService;
