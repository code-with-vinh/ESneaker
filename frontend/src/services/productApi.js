import apiClient from "./apiClient";

export const getAllProducts = async (params = {}) => {
    const response = await apiClient.get("/products", { params });
    return response.data;
};

export const getProductBySlug = async (slug) => {
    const response = await apiClient.get(`/products/${slug}`);
    return response.data;
};

export const getProductImage = async (id) => {
    const reponse = await apiClient.get(`/products/image/${id}`);
    return reponse.data
}

export const createProduct = async (data) => {
    const response = await apiClient.post("/products", data);
    return response.data;
};

export const updateProduct = async (id, data) => {
    const response = await apiClient.put(`/products/${id}`, data);
    return response.data;
};

export const deleteProduct = async (id) => {
    const response = await apiClient.delete(`/products/${id}`);
    return response.data;
};

const productApi = {
    getAllProducts,
    getProductBySlug,
    createProduct,
    updateProduct,
    deleteProduct,
    getProductImage,
};

export default productApi;
