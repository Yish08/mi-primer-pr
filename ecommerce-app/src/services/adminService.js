import apiClient from "./apiClient";

export async function getAdminStats() {
  const response = await apiClient.get("/admin/stats");
  return response.data;
}

export async function updateOrderStatus(orderId, payload) {
  const response = await apiClient.put(`/orders/${orderId}`, payload);
  return response.data;
}
