import apiClient from "./apiClient";

export async function getCategoryById(id) {
    const response = await apiClient.get(`/categories/${id}`);
    return response.data;
}

export async function getProductByCategory(id) {
    const response = await apiClient.get("/products/search", {
        params: { category: id },
    });
    return response.data.products;
}

export async function getAllCategories() {
    const response = await apiClient.get("/categories");
    return response.data;
}

export async function createCategory(categoryData) {
    const response = await apiClient.post("/categories", categoryData);
    return response.data;
}

export async function updateCategory(id, categoryData) {
    const response = await apiClient.put(`/categories/${id}`, categoryData);
    return response.data;
}

export async function deleteCategory(id) {
    await apiClient.delete(`/categories/${id}`);
}