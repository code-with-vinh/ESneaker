import apiClient from "./apiClient";

export const authService = {
  /**
   * Bước 1: Khởi tạo đăng ký, gửi OTP về email.
   * POST /api/auth/register/init
   * Body: { email, password, fullName, phone }
   */
  registerInit: async (data) => {
    const response = await apiClient.post("/auth/register/init", data);
    return response.data;
  },

  /**
   * Bước 2: Xác nhận OTP để hoàn tất đăng ký.
   * POST /api/auth/register/confirm
   * Body: { email, otp }
   */
  registerConfirm: async (data) => {
    const response = await apiClient.post("/auth/register/confirm", data);
    return response.data;
  },

  /**
   * Đăng nhập và lấy JWT token.
   * POST /api/auth/login
   * Body: { email, password }
   */
  login: async (credentials) => {
    const response = await apiClient.post("/auth/login", credentials);
    return response.data;
  },

  /**
   * Đăng xuất.
   * POST /api/auth/logout
   */
  logout: async () => {
    const response = await apiClient.post("/auth/logout");
    return response.data;
  },
};
