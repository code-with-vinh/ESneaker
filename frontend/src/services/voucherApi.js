import apiClient from "./apiClient";

export const getAllVouchers = async () => {
  const response = await apiClient.get("/vouchers/admin/all");
  return response.data;
};

export const createVoucher = async (data) => {
  const response = await apiClient.post("/vouchers", data);
  return response.data;
};

export const updateVoucher = async (id, data) => {
  const response = await apiClient.put(`/vouchers/${id}`, data);
  return response.data;
};

export const toggleVoucherStatus = async (id) => {
  const response = await apiClient.patch(`/vouchers/${id}/toggle`);
  return response.data;
};

export const checkVoucher = async (code, totalPrice) => {
  const response = await apiClient.get("/vouchers/check", {
    params: { code, totalPrice }
  });
  return response.data;
};

export const deleteVoucher = async (id) => {
  const response = await apiClient.delete(`/vouchers/${id}`);
  return response.data;
};
