import apiClient from "./apiClient";

export const getAllBrands = async () => {
    const response = await apiClient.get("/brands");
    return response.data;
};

export const createBrand = async (data) => {
    const response = await apiClient.post("/brands", data);
    return response.data;
};

export const updateBrand = async (id, data) => {
    const response = await apiClient.put(`/brands/${id}`, data);
    return response.data;
};

export const deleteBrand = async (id) => {
    const response = await apiClient.delete(`/brands/${id}`);
    return response.data;
};

const brandApi = {
    getAllBrands,
    createBrand,
    updateBrand,
    deleteBrand,
};

export default brandApi;
