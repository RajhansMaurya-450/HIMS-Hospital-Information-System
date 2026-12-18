
import api from "./api";

export const getPatients = async (params = {}) => {
  const response = await api.get("/patients", { params });
  return response.data;
};

export const createPatient = async (patientData) => {
  const response = await api.post("/patients", patientData);
  return response.data;
};

export const updatePatient = async (id, patientData) => {
  const response = await api.put(`/patients/${id}`, patientData);
  return response.data;
};

export const archivePatient = async (id) => {
  const response = await api.patch(`/patients/${id}/archive`);
  return response.data;
};

export const restorePatient = async (id) => {
  const response = await api.patch(`/patients/${id}/restore`);
  return response.data;
};
