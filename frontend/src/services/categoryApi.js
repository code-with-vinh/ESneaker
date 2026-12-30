import apiClient from "./apiClient";

export const getAllCategories = async () => {
    const response = await apiClient.get("/categories");
    return response.data;
};

const categoryApi = {
    getAllCategories,
};

export default categoryApi;
