import apiClient from "./apiClient";

/** Lấy danh sách đơn hàng của người dùng đang đăng nhập */
export async function getMyOrders(page = 0, limit = 10) {
  const response = await apiClient.get("/orders", {
    params: { page, limit },
  });
  return response.data.content; // Spring Page result wrapper
}

/** Lấy chi tiết một đơn hàng theo mã */
export async function getOrderById(orderCode) {
  const response = await apiClient.get(`/orders/${orderCode}`);
  return response.data;
}

/** Admin: lấy toàn bộ đơn hàng có phân trang */
export async function getAllOrders(page = 0, limit = 100) {
  const response = await apiClient.get("/orders/admin/all", {
    params: { page, limit },
  });
  // Xử lý response dạng Spring Page
  return response.data.content || response.data;
}

/** Admin: cập nhật trạng thái đơn hàng */
export async function updateOrderStatus(orderCode, newStatus) {
  const response = await apiClient.patch(`/orders/admin/${orderCode}/status`, {
    status: newStatus,
  });

  return {
    order: response.data,
    oldStatus: "UNKNOWN",
    newStatus: response.data.status
  };
}

/** Hủy đơn hàng */
export async function cancelOrder(orderCode) {
  const response = await apiClient.post(`/orders/${orderCode}/cancel`);
  return response.data;
}

/** Admin: cập nhật mã vận đơn */
export async function updateOrderTrackingCode(orderCode, trackingCode) {
  const response = await apiClient.put(`/orders/admin/${orderCode}/tracking-code`, { trackingCode });
  return response.data;
}

/** Tạo đơn hàng mới */
export async function createOrder(orderData, options = {}) {
  const headers = {};
  if (options.idempotencyKey) {
    headers["Idempotency-Key"] = options.idempotencyKey;
  }

  const response = await apiClient.post("/orders", orderData, { headers });
  return response.data;
}

/** Tính trước tổng tiền thanh toán từ backend */
export async function quoteOrder(orderData, options = {}) {
  const response = await apiClient.post("/orders/quote", orderData, {
    signal: options.signal,
  });
  return response.data;
}

const orderApi = {
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  cancelOrder,
  createOrder,
  quoteOrder,
  updateOrderTrackingCode,
};

export default orderApi;
