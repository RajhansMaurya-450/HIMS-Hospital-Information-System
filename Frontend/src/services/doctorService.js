
import api from "./api";

// Get doctors with search, pagination and archive filter
export const getDoctors = async (params = {}) => {
    const response = await api.get("/doctors", { params });
    return response.data;
};


export const createDoctor = async (doctorData) => {
    const response = await api.post("/doctors", doctorData);
    return response.data;
};


export const updateDoctor = async (id, doctorData) => {
    const response = await api.put(`/doctors/${id}`, doctorData);
    return response.data;
};


export const archiveDoctor = async (id) => {
    const response = await api.patch(`/doctors/${id}/archive`);
    return response.data;
};


export const restoreDoctor = async (id) => {
    const response = await api.patch(`/doctors/${id}/restore`);
    return response.data;
};
