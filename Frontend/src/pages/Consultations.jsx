import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  FiPlus, FiSearch, FiEye, FiX, FiTrash2,
  FiPlusCircle, FiFileText
} from "react-icons/fi";

import api from "../services/api";
import {
  getConsultations,
  createConsultation
} from "../services/consultationService";
import { useAuth } from "../context/AuthContext";

const initialForm = {
  appointment: "",
  symptoms: "",
  diagnosis: "",
  notes: "",
  prescription: []
};

function Consultations() {
  const { user } = useAuth();
  const isAdmin = user?.role?.toLowerCase() === "admin";

  const [consultations, setConsultations] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const [selectedConsultation, setSelectedConsultation] = useState(null);
  const [form, setForm] = useState(initialForm);

  const fetchConsultations = async () => {
    try {
      setLoading(true);
      const response = await getConsultations();
      setConsultations(response.data || []);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to load consultations"
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchCheckedInAppointments = async () => {
    try {
      const response = await api.get("/appointments", {
        params: {
          status: "Checked-in",
          page: 1,
          limit: 100
        }
      });

      const data =
        response.data.appointments ||
        response.data.data ||
        [];

      setAppointments(data);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Failed to load checked-in appointments"
      );
    }
  };

  useEffect(() => {
    fetchConsultations();
  }, []);

  const filteredConsultations = useMemo(() => {
    const query = search.toLowerCase().trim();

    if (!query) return consultations;

    return consultations.filter((item) => {
      const patientName = item.patient?.name || "";
      const uhid = item.patient?.uhid || "";
      const doctorName = item.doctor?.name || "";
      const diagnosis = item.diagnosis || "";

      return (
        patientName.toLowerCase().includes(query) ||
        uhid.toLowerCase().includes(query) ||
        doctorName.toLowerCase().includes(query) ||
        diagnosis.toLowerCase().includes(query)
      );
    });
  }, [consultations, search]);

  const openCreateModal = async () => {
    setForm(initialForm);
    await fetchCheckedInAppointments();
    setShowForm(true);
  };

  const closeCreateModal = () => {
    setShowForm(false);
    setForm(initialForm);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const addMedicine = () => {
    setForm((prev) => ({
      ...prev,
      prescription: [
        ...prev.prescription,
        {
          medicine: "",
          dosage: "",
          duration: "",
          instructions: ""
        }
      ]
    }));
  };

  const updateMedicine = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      prescription: prev.prescription.map((medicine, i) =>
        i === index
          ? { ...medicine, [field]: value }
          : medicine
      )
    }));
  };

  const removeMedicine = (index) => {
    setForm((prev) => ({
      ...prev,
      prescription: prev.prescription.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.appointment || !form.symptoms.trim() || !form.diagnosis.trim()) {
      toast.error("Please fill all required fields");
      return;
    }

    const invalidMedicine = form.prescription.some(
      (medicine) =>
        !medicine.medicine.trim() ||
        !medicine.dosage.trim() ||
        !medicine.duration.trim()
    );

    if (invalidMedicine) {
      toast.error("Please complete all required medicine fields");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        ...form,
        symptoms: form.symptoms.trim(),
        diagnosis: form.diagnosis.trim(),
        notes: form.notes.trim(),
        prescription: form.prescription.map((medicine) => ({
          medicine: medicine.medicine.trim(),
          dosage: medicine.dosage.trim(),
          duration: medicine.duration.trim(),
          instructions: medicine.instructions.trim()
        }))
      };

      const response = await createConsultation(payload);

      toast.success(
        response.message || "Consultation created successfully"
      );

      closeCreateModal();
      fetchConsultations();
      fetchCheckedInAppointments();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Failed to create consultation"
      );
    } finally {
      setSaving(false);
    }
  };

  const openDetails = (consultation) => {
    setSelectedConsultation(consultation);
    setShowDetails(true);
  };

  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const selectedAppointment = appointments.find(
    (appointment) => appointment._id === form.appointment
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Consultations
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage patient consultations and prescriptions
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={openCreateModal}
            className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-white hover:bg-blue-700"
          >
            <FiPlus />
            New Consultation
          </button>
        )}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total Consultations</p>
          <h2 className="mt-2 text-2xl font-bold text-slate-800">
            {consultations.length}
          </h2>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Today's Consultations</p>
          <h2 className="mt-2 text-2xl font-bold text-slate-800">
            {
              consultations.filter((item) => {
                const today = new Date().toDateString();
                return new Date(item.consultationDate).toDateString() === today;
              }).length
            }
          </h2>
        </div>
      </div>

      {/* Listing */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 p-4">
          <h2 className="font-semibold text-slate-800">
            Consultation Records
          </h2>

          <div className="relative w-full sm:w-72">
            <FiSearch className="absolute left-3 top-3 text-slate-400" />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient, UHID, doctor..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-3">Patient</th>
                <th className="px-5 py-3">UHID</th>
                <th className="px-5 py-3">Doctor</th>
                <th className="px-5 py-3">Diagnosis</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3 text-center">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-10 text-center text-slate-500">
                    Loading consultations...
                  </td>
                </tr>
              ) : filteredConsultations.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-10 text-center text-slate-500">
                    No consultations found
                  </td>
                </tr>
              ) : (
                filteredConsultations.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50">
                    <td className="px-5 py-4 font-medium text-slate-800">
                      {item.patient?.name || "-"}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {item.patient?.uhid || "-"}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {item.doctor?.name || "-"}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {item.diagnosis || "-"}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {formatDate(item.consultationDate)}
                    </td>

                    <td className="px-5 py-4 text-center">
                      <button
                        onClick={() => openDetails(item)}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-2 text-blue-600 hover:bg-blue-100"
                      >
                        <FiEye />
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Consultation Modal */}
      {isAdmin && showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-5">
          <div className="max-h-[95vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  New Consultation
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Record diagnosis and prescription
                </p>
              </div>

              <button
                onClick={closeCreateModal}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <FiX size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-5">
              {/* Appointment */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Checked-in Appointment *
                </label>

                <select
                  name="appointment"
                  value={form.appointment}
                  onChange={handleFormChange}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
                >
                  <option value="">Select appointment</option>

                  {appointments.map((appointment) => (
                    <option key={appointment._id} value={appointment._id}>
                      {appointment.patient?.name || "Patient"} (
                      {appointment.patient?.uhid || "No UHID"}) -{" "}
                      {appointment.doctor?.name || "Doctor"} -{" "}
                      {formatDate(appointment.date)} {appointment.time || ""}
                    </option>
                  ))}
                </select>

                {appointments.length === 0 && (
                  <p className="mt-2 text-sm text-amber-600">
                    No Checked-in appointments available.
                  </p>
                )}
              </div>

              {selectedAppointment && (
                <div className="rounded-lg bg-blue-50 p-4 text-sm text-slate-700">
                  <p>
                    <strong>Patient:</strong>{" "}
                    {selectedAppointment.patient?.name || "-"}
                  </p>
                  <p className="mt-1">
                    <strong>Doctor:</strong>{" "}
                    {selectedAppointment.doctor?.name || "-"}
                  </p>
                  <p className="mt-1">
                    <strong>Department:</strong>{" "}
                    {selectedAppointment.department || "-"}
                  </p>
                </div>
              )}

              {/* Symptoms */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Symptoms *
                </label>

                <textarea
                  name="symptoms"
                  value={form.symptoms}
                  onChange={handleFormChange}
                  required
                  rows="3"
                  placeholder="Enter patient symptoms..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
                />
              </div>

              {/* Diagnosis */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Diagnosis *
                </label>

                <textarea
                  name="diagnosis"
                  value={form.diagnosis}
                  onChange={handleFormChange}
                  required
                  rows="3"
                  placeholder="Enter diagnosis..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Doctor's Notes
                </label>

                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleFormChange}
                  rows="3"
                  placeholder="Additional consultation notes..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
                />
              </div>

              {/* Prescription */}
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-slate-800">
                      Prescription
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Add one or more medicines
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={addMedicine}
                    className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-100"
                  >
                    <FiPlusCircle />
                    Add Medicine
                  </button>
                </div>

                {form.prescription.length === 0 && (
                  <p className="py-4 text-center text-sm text-slate-400">
                    No medicines added
                  </p>
                )}

                <div className="space-y-4">
                  {form.prescription.map((medicine, index) => (
                    <div
                      key={index}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-4"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-slate-700">
                          Medicine {index + 1}
                        </h4>

                        <button
                          type="button"
                          onClick={() => removeMedicine(index)}
                          className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                        >
                          <FiTrash2 />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-600">
                            Medicine Name *
                          </label>
                          <input
                            value={medicine.medicine}
                            onChange={(e) =>
                              updateMedicine(index, "medicine", e.target.value)
                            }
                            required
                            placeholder="e.g. Paracetamol"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-600">
                            Dosage *
                          </label>
                          <input
                            value={medicine.dosage}
                            onChange={(e) =>
                              updateMedicine(index, "dosage", e.target.value)
                            }
                            required
                            placeholder="e.g. 500mg twice daily"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-600">
                            Duration *
                          </label>
                          <input
                            value={medicine.duration}
                            onChange={(e) =>
                              updateMedicine(index, "duration", e.target.value)
                            }
                            required
                            placeholder="e.g. 5 days"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-600">
                            Instructions
                          </label>
                          <input
                            value={medicine.instructions}
                            onChange={(e) =>
                              updateMedicine(index, "instructions", e.target.value)
                            }
                            placeholder="e.g. After meals"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeCreateModal}
                  className="rounded-lg border border-slate-300 px-5 py-2.5 text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || appointments.length === 0}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Consultation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Consultation Details Modal */}
      {showDetails && selectedConsultation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-5">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b p-5">
              <div className="flex items-center gap-2">
                <FiFileText className="text-blue-600" size={20} />
                <h2 className="text-lg font-bold text-slate-800">
                  Consultation Details
                </h2>
              </div>

              <button
                onClick={() => setShowDetails(false)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <FiX size={20} />
              </button>
            </div>

            <div className="space-y-5 p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-500">Patient</p>
                  <p className="mt-1 font-medium">
                    {selectedConsultation.patient?.name || "-"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">UHID</p>
                  <p className="mt-1 font-medium">
                    {selectedConsultation.patient?.uhid || "-"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Doctor</p>
                  <p className="mt-1 font-medium">
                    {selectedConsultation.doctor?.name || "-"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Department</p>
                  <p className="mt-1 font-medium">
                    {selectedConsultation.doctor?.department || "-"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Consultation Date</p>
                  <p className="mt-1 font-medium">
                    {formatDate(selectedConsultation.consultationDate)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Patient Phone</p>
                  <p className="mt-1 font-medium">
                    {selectedConsultation.patient?.phone || "-"}
                  </p>
                </div>
              </div>

              <div className="border-t pt-4">
                <h3 className="mb-2 font-semibold text-slate-800">
                  Symptoms
                </h3>
                <p className="whitespace-pre-wrap text-sm text-slate-600">
                  {selectedConsultation.symptoms || "-"}
                </p>
              </div>

              <div>
                <h3 className="mb-2 font-semibold text-slate-800">
                  Diagnosis
                </h3>
                <p className="whitespace-pre-wrap text-sm text-slate-600">
                  {selectedConsultation.diagnosis || "-"}
                </p>
              </div>

              <div>
                <h3 className="mb-2 font-semibold text-slate-800">
                  Doctor's Notes
                </h3>
                <p className="whitespace-pre-wrap text-sm text-slate-600">
                  {selectedConsultation.notes || "-"}
                </p>
              </div>

              <div className="border-t pt-4">
                <h3 className="mb-3 font-semibold text-slate-800">
                  Prescription
                </h3>

                {!selectedConsultation.prescription?.length ? (
                  <p className="text-sm text-slate-400">
                    No prescription available
                  </p>
                ) : (
                  <div className="space-y-3">
                    {selectedConsultation.prescription.map((medicine, index) => (
                      <div
                        key={index}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-4"
                      >
                        <p className="font-semibold text-slate-800">
                          {index + 1}. {medicine.medicine}
                        </p>

                        <div className="mt-2 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                          <p>
                            <span className="text-slate-500">Dosage:</span>{" "}
                            {medicine.dosage}
                          </p>
                          <p>
                            <span className="text-slate-500">Duration:</span>{" "}
                            {medicine.duration}
                          </p>
                        </div>

                        {medicine.instructions && (
                          <p className="mt-2 text-sm text-slate-600">
                            <span className="text-slate-500">Instructions:</span>{" "}
                            {medicine.instructions}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Consultations;
