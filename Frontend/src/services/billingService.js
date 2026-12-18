
import api from "./api";

// Get all bills with optional payment status filter
export const getBills = async (params = {}) => {
  const response = await api.get("/bills", { params });
  return response.data;
};

// Get bill details by ID
export const getBillById = async (id) => {
  const response = await api.get(`/bills/${id}`);
  return response.data;
};

// Create new bill
export const createBill = async (data) => {
  const response = await api.post("/bills", data);
  return response.data;
};

// Record payment against a bill
export const recordPayment = async (data) => {
  const response = await api.post("/payments", data);
  return response.data;
};

// Get payment history
export const getPayments = async (params = {}) => {
  const response = await api.get("/payments", { params });
  return response.data;
};
