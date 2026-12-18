
import api from "./api";

// Get beds with search, filters and pagination
export const getBeds = async (params = {}) => {
  const response = await api.get("/beds", { params });
  return response.data;
};

// Create a new bed
export const createBed = async (data) => {
  const response = await api.post("/beds", data);
  return response.data;
};

// Update bed details
export const updateBed = async (id, data) => {
  const response = await api.put(`/beds/${id}`, data);
  return response.data;
};
