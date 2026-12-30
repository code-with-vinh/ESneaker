import apiClient from "./apiClient";

export async function getDashboardStats() {
  const response = await apiClient.get("/admin/dashboard/stats");
  return response.data;
}

export async function getRevenueStats() {
  const response = await apiClient.get("/admin/dashboard/revenue");
  return response.data;
}

export async function getOrderStatusStats() {
  const response = await apiClient.get("/admin/dashboard/order-status");
  return response.data;
}

export async function getPaymentMethodStats() {
  const response = await apiClient.get("/admin/dashboard/payment-method");
  return response.data;
}

export async function getTopProducts() {
  const response = await apiClient.get("/admin/dashboard/top-products");
  return response.data;
}

export async function exportDashboardCSV() {
  const response = await apiClient.get("/admin/dashboard/export", {
    responseType: "blob",
  });
  
  // Create a URL for the blob
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement("a");
  link.href = url;
  
  // Current time for filename
  const timestamp = new Date().toISOString().slice(0, 10);
  link.setAttribute("download", `esneaker-export-${timestamp}.csv`);
  
  // Append to html link element page
  document.body.appendChild(link);
  
  // Start download
  link.click();
  
  // Clean up and remove the link
  link.parentNode.removeChild(link);
}
