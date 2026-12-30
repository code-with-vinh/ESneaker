import apiClient from "./apiClient";

export async function getPaymentReconciliations(params = {}) {
  const response = await apiClient.get("/admin/payment-reconciliations", {
    params,
  });
  return response.data;
}

export async function matchPaymentReconciliation(id, payload) {
  const response = await apiClient.post(
    `/admin/payment-reconciliations/${id}/match`,
    payload,
  );
  return response.data;
}

export async function ignorePaymentReconciliation(id, payload = {}) {
  const response = await apiClient.post(
    `/admin/payment-reconciliations/${id}/ignore`,
    payload,
  );
  return response.data;
}

export async function getPaymentTransactions(params = {}) {
  const response = await apiClient.get("/admin/payment-transactions", {
    params,
  });
  return response.data;
}

export async function syncSePayTransactions(params = {}) {
  const response = await apiClient.post("/admin/payment-reconciliations/sync", null, {
    params,
  });
  return response.data;
}
