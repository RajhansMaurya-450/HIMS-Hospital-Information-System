
import api from "./api";

// Get all discharge records
export const getDischarges = async (params = {}) => {
    const response = await api.get("/discharges", { params });
    return response.data;
};

// Initiate discharge
export const initiateDischarge = async (data) => {
    const response = await api.post("/discharges", data);
    return response.data;
};

// Finalise discharge (Admin only)
export const finaliseDischarge = async (id, data = {}) => {
    const response = await api.patch(`/discharges/${id}/finalise`, data);
    return response.data;
};
