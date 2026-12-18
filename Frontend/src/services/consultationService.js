import api from "./api";

export const getConsultations = async () => {
  return (await api.get("/consultations")).data;
};

export const getConsultationById = async (id) => {
  return (await api.get(`/consultations/${id}`)).data;
};

export const getPatientConsultations = async (patientId) => {
  return (await api.get(`/consultations/patient/${patientId}`)).data;
};

export const createConsultation = async (data) => {
  return (await api.post("/consultations", data)).data;
};
