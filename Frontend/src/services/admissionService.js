import api from "./api";

export const getAdmissions = async (params = {}) => {
  const response = await api.get("/admissions", { params });
  return response.data;
};

export const getAdmissionById = async (id) => {
  const response = await api.get(`/admissions/${id}`);
  return response.data;
};

export const createAdmission = async (data) => {
  const response = await api.post("/admissions", data);
  return response.data;
};
