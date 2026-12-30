import apiClient from "./apiClient";

export const getCart = async () => (await apiClient.get("/cart")).data;
export const addToCart = async (data) => (await apiClient.post("/cart", data)).data;
export const updateCartQuantity = async (itemId, quantity) => (await apiClient.put(`/cart/${itemId}`, { quantity })).data;
export const removeFromCart = async (itemId) => (await apiClient.delete(`/cart/${itemId}`)).data;
export const clearCart = async () => (await apiClient.delete("/cart")).data;
export const mergeGuestCart = async () => (await apiClient.post("/cart/merge")).data;
