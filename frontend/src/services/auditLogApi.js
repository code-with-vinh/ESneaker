import apiClient from "./apiClient";

/** Get all audit logs with pagination */
export async function getAllAuditLogs(page = 0, size = 20) {
  const response = await apiClient.get("/admin/audit-logs", {
    params: { page, size },
  });
  return response.data;
}

/** Get audit logs by user with pagination */
export async function getAuditLogsByUser(userId, page = 0, size = 20) {
  const response = await apiClient.get(`/admin/audit-logs/user/${userId}`, {
    params: { page, size },
  });
  return response.data;
}

/** Get audit logs by action type with pagination */
export async function getAuditLogsByAction(action, page = 0, size = 20) {
  const response = await apiClient.get(`/admin/audit-logs/action/${action}`, {
    params: { page, size },
  });
  return response.data;
}

/** Legacy support for local logging (placeholder) */
export function addAuditLog(entry) {
  console.log("Local Audit Log (mock):", entry);
  return entry;
}
