import apiClient from "./apiClient";

/** Get all variants of a product by ID (Now includes SKU field) */
export async function getVariantsByProductId(productId) {
  const response = await apiClient.get(`/products/id/${productId}/variants`);
  return response.data;
}

/** Get variants by product slug (for product detail page) */
export async function getVariantsByProductSlug(slug) {
  const response = await apiClient.get(`/products/slug/${slug}/variants`);
  return response.data;
}

/** Get all variants (Admin only) */
export async function getAllVariants(page = 0, size = 10, search = "", status = "ALL") {
  const response = await apiClient.get("/admin/variants", {
    params: { page, size, search, status }
  });
  return response.data;
}

/** Create new variant (Admin only) */
export async function createVariant(data) {
  const response = await apiClient.post("/admin/variants", data);
  return response.data;
}

/** Update variant (Admin only) */
export async function updateVariant(id, data) {
  const response = await apiClient.put(`/admin/variants/${id}`, data);
  return response.data;
}

/** Delete variant (Admin only) */
export async function deleteVariant(id) {
  const response = await apiClient.delete(`/admin/variants/${id}`);
  return response.data;
}

/** Export stock to Excel (Admin only) */
export async function exportStockExcel() {
  const response = await apiClient.get("/admin/variants/export-stock", {
    responseType: "blob",
  });
  return response.data;
}

/** Import stock from Excel (Admin only)
 * @param {File} file
 * @param {"IMPORT"|"EXPORT"|"ADJUST"} type - IMPORT: add, EXPORT: subtract, ADJUST: set exact
 */
export async function importStockExcel(file, type = "ADJUST") {
  const formData = new FormData();
  formData.append("file", file);
  const response = await apiClient.post(
    `/admin/variants/import-stock?type=${type}`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return response.data;
}
