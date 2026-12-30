import apiClient from "./apiClient";

/** Toggle wishlist for a product (add or remove) */
export const toggleWishlist = async (productId) =>
  (await apiClient.post(`/wishlist/${productId}`)).data;

/** Get current user's wishlist with pagination */
export const getWishlist = async (page = 0, size = 12) =>
  (await apiClient.get("/wishlist", { params: { page, size } })).data;

/** Check if a product is in wishlist */
export const checkWishlistStatus = async (productId) =>
  (await apiClient.get(`/wishlist/check/${productId}`)).data;

/** Get all wishlisted product IDs for the user */
export const getWishlistIds = async () =>
  (await apiClient.get("/wishlist/ids")).data;
