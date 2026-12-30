import apiClient from "./apiClient";

export const getAllUsers = async (params = {}) => {
    const response = await apiClient.get("/admin/users", { params });
    return response.data;
};

export const getUserById = async (id) => {
    const response = await apiClient.get(`/admin/users/${id}`);
    return response.data;
};

export const updateUserStatus = async (id, statusData) => {
    const response = await apiClient.put(`/admin/users/${id}/status`, statusData);
    return response.data;
};

export const uploadUserAvatarByAdmin = async (id, file) => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await apiClient.post(`/admin/users/${id}/avatar`, formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return response.data;
};

export const updateUser = async (id, data) => {
    const response = await apiClient.put(`/admin/users/${id}`, data);
    return response.data;
};

const adminApi = {
    getAllUsers,
    getUserById,
    updateUserStatus,
    uploadUserAvatarByAdmin,
    updateUser
};

export default adminApi;
