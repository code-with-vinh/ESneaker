import apiClient from "./apiClient";

export const getMyProfile = async () => {
    const response = await apiClient.get("/user/profile");
    return response.data;
};

export const updateMyProfile = async (data) => {
    const response = await apiClient.put("/user/profile", data);
    return response.data;
};

export const uploadAvatar = async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await apiClient.post("/user/profile/avatar", formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return response.data;
};

const userApi = {
    getMyProfile,
    updateMyProfile,
    uploadAvatar,
};

export default userApi;
