import apiClient from "./apiClient";

/** Import stock (Admin only) */
export async function importStock(data) {
  const response = await apiClient.post("/admin/inventory/import", data);
  return response.data;
}

/** Export stock (Admin only) */
export async function exportStock(data) {
  const response = await apiClient.post("/admin/inventory/export", data);
  return response.data;
}

/** Adjust stock (Admin only) */
export async function adjustStock(data) {
  const response = await apiClient.post("/admin/inventory/adjust", data);
  return response.data;
}

/** Get low stock alerts (Admin only) */
export async function getLowStock(threshold = 10) {
  const response = await apiClient.get("/admin/inventory/low-stock", {
    params: { threshold },
  });
  return response.data;
}
