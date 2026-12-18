
import api from "./api";

// Get all appointments with optional search and status filters
export const getAppointments = async (params = {}) => {
    const response = await api.get("/appointments", { params });
    return response.data;
};

// Get appointment by ID
export const getAppointmentById = async (id) => {
    const response = await api.get(`/appointments/${id}`);
    return response.data;
};

// Book new appointment
export const createAppointment = async (appointmentData) => {
    const response = await api.post("/appointments", appointmentData);
    return response.data;
};

// Update appointment status
export const updateAppointmentStatus = async (id, status) => {
    const response = await api.patch(`/appointments/${id}/status`, { status });
    return response.data;
};
