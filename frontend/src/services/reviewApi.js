import apiClient from "./apiClient";

/** Get reviews for a product. Strips null/undefined params so backend doesn't receive "null" strings. */
export const getProductReviews = async (productId, { rating, hasImage, hasComment, page = 0, size = 5 } = {}) => {
  // Remove null/undefined so Axios doesn't serialize them as "null" strings → causes 500
  const params = Object.fromEntries(
    Object.entries({ rating, hasImage, hasComment, page, size }).filter(
      ([, v]) => v !== null && v !== undefined
    )
  );
  return (await apiClient.get(`/reviews/product/${productId}`, { params })).data;
};

/** Post a new review */
export const postReview = async (reviewData) =>
  (await apiClient.post("/reviews", reviewData)).data;

/** Get a specific review by orderId and productId */
export const getReviewByOrderAndProduct = async (orderId, productId) => {
  return (await apiClient.get(`/reviews/order/${orderId}/product/${productId}`)).data;
};

/** Get a list of reviewed product IDs for a specific order */
export const getReviewedProductIdsByOrder = async (orderId) => {
  return (await apiClient.get(`/reviews/order/${orderId}/reviewed-products`)).data;
};

/** Get current user's review history with pagination */
export const getMyReviews = async (page = 0, size = 10) => {
  return (await apiClient.get("/reviews/me", { params: { page, size } })).data;
};

/** Get current user's pending reviews (delivered products not yet reviewed) */
export const getMyPendingReviews = async (page = 0, size = 10) => {
  return (await apiClient.get("/reviews/me/pending", { params: { page, size } })).data;
};
