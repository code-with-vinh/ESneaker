import axios from "axios";

// Base instance
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

// Helper to get or create session ID
const getSessionId = () => {
  let sessionId = localStorage.getItem("cart_session_id");
  if (!sessionId) {
    sessionId = `sess_${Math.random().toString(36).substring(2, 15)}_${Date.now()}`;
    localStorage.setItem("cart_session_id", sessionId);
  }
  return sessionId;
};

// Request interceptor to inject JWT and Session ID
apiClient.interceptors.request.use(
  (config) => {
    // Inject Authorization Token
    const token = localStorage.getItem("auth_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Always inject Session ID for guest cart consistency
    config.headers["X-Session-ID"] = getSessionId();

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response interceptor (e.g. for handling 401 token expiry)
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    const originalRequest = error.config;

    // Check if error is 401 and we aren't already retrying (prevent infinite loops)
    if (error.response?.status === 401 && !originalRequest._retry) {
      // Typically handle refresh token here, or dispatch logout action
      // E.g., global dispatch logout event:
      // store.dispatch(logout());
    }
    return Promise.reject(error);
  },
);

export default apiClient;
