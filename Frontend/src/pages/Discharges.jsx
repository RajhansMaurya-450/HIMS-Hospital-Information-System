
import { useCallback, useEffect, useState } from "react";
import { FiPlus, FiSearch, FiX, FiEye } from "react-icons/fi";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import {
  getDischarges,
  initiateDischarge,
  finaliseDischarge,
} from "../services/dischargeService";

const initialForm = {
  admission: "",
  diagnosis: "",
  summary: "",
  advice: "",
  followUp: "",
};

const Discharges = () => {
  const { user } = useAuth();
  const isAdmin = user?.role?.toLowerCase() === "admin";

  const [discharges, setDischarges] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [selectedDischarge, setSelectedDischarge] = useState(null);

  const [saving, setSaving] = useState(false);
  const [admissions, setAdmissions] = useState([]);

  const [form, setForm] = useState(initialForm);

  // Finalise discharge modal
  const [showFinaliseModal, setShowFinaliseModal] = useState(false);
  const [finaliseTarget, setFinaliseTarget] = useState(null);
  const [overrideUsed, setOverrideUsed] = useState(false);
  const [overrideReason, setOverrideReason] = useState("");

  // Fetch discharge records
  const fetchDischarges = useCallback(async () => {
    try {
      setLoading(true);

      const response = await getDischarges({
        page: currentPage,
        search,
        status,
      });

      setDischarges(
        response.data || response.discharges || []
      );

      setPagination(response.pagination || {});
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to fetch discharges"
      );
    } finally {
      setLoading(false);
    }
  }, [currentPage, search, status]);

  useEffect(() => {
    fetchDischarges();
  }, [fetchDischarges]);

  // Fetch active admissions for discharge initiation
  const fetchActiveAdmissions = async () => {
    try {
      const response = await api.get("/admissions", {
        params: {
          status: "Admitted",
          page: 1,
        },
      });

      setAdmissions(response.data.data || response.data.admissions || []);
    } catch (error) {
      toast.error("Failed to load active admissions");
    }
  };

  const openInitiateModal = async () => {
    setForm(initialForm);
    setShowModal(true);
    await fetchActiveAdmissions();
  };

  // Initiate discharge
  const handleInitiate = async (e) => {
    e.preventDefault();

    if (
      !form.admission ||
      !form.diagnosis.trim() ||
      !form.summary.trim() ||
      !form.advice.trim()
    ) {
      toast.error("Please fill all required fields");
      return;
    }

    try {
      setSaving(true);

      await initiateDischarge(form);

      toast.success("Discharge initiated successfully");
      setShowModal(false);
      setForm(initialForm);

      if (currentPage !== 1) {
        setCurrentPage(1);
      } else {
        fetchDischarges();
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to initiate discharge"
      );
    } finally {
      setSaving(false);
    }
  };

  // Fetch discharge details
  const handleViewDetails = async (id) => {
    try {
      const response = await api.get(`/discharges/${id}`);

      setSelectedDischarge(
        response.data.data || response.data.discharge
      );

      setShowDetails(true);
    } catch (error) {
      toast.error("Failed to load discharge details");
    }
  };

  // Open finalise modal
  const openFinaliseModal = (discharge) => {
    setFinaliseTarget(discharge);
    setOverrideUsed(false);
    setOverrideReason("");
    setShowFinaliseModal(true);
  };

  // Finalise discharge
  const handleFinalise = async (e) => {
    e.preventDefault();

    if (overrideUsed && !overrideReason.trim()) {
      toast.error("Please enter an override reason");
      return;
    }

    try {
      setSaving(true);

      const payload = overrideUsed
        ? {
            overrideUsed: true,
            overrideReason: overrideReason.trim(),
          }
        : {};

      await finaliseDischarge(finaliseTarget._id, payload);

      toast.success("Patient discharged successfully");

      setShowFinaliseModal(false);
      setFinaliseTarget(null);

      fetchDischarges();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to finalise discharge"
      );
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleDateString("en-IN");
  };

  const statusStyle = (value) =>
    value === "Discharged"
      ? "bg-green-100 text-green-700"
      : "bg-yellow-100 text-yellow-700";

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Discharge Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage patient discharge and finalisation.
          </p>
        </div>

        <button
          onClick={openInitiateModal}
          className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium"
        >
          <FiPlus /> Initiate Discharge
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="relative">
            <FiSearch className="absolute left-3 top-3 text-slate-400" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search patient or UHID..."
              className="w-full border border-slate-300 rounded-lg pl-10 pr-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setCurrentPage(1);
            }}
            className="border border-slate-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Discharges</option>
            <option value="Initiated">Initiated</option>
            <option value="Discharged">Discharged</option>
          </select>
        </div>
      </div>

      {/* Discharge Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <h2 className="font-semibold text-slate-800">
            Discharge Records
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {pagination.totalRecords ?? discharges.length} total records
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-3 font-medium">Patient</th>
                <th className="px-5 py-3 font-medium">UHID</th>
                <th className="px-5 py-3 font-medium">Diagnosis</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Initiated Date</th>
                <th className="px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center py-10 text-slate-500">
                    Loading discharge records...
                  </td>
                </tr>
              ) : discharges.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-10 text-slate-500">
                    No discharge records found.
                  </td>
                </tr>
              ) : (
                discharges.map((discharge) => (
                  <tr key={discharge._id} className="hover:bg-slate-50">
                    <td className="px-5 py-4 font-medium text-slate-800">
                      {discharge.patient?.name || "N/A"}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {discharge.patient?.uhid || "N/A"}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {discharge.diagnosis || "N/A"}
                    </td>

                    <td className="px-5 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusStyle(discharge.status)}`}>
                        {discharge.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {formatDate(discharge.createdAt)}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleViewDetails(discharge._id)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                          title="View details"
                        >
                          <FiEye />
                        </button>

                        {isAdmin && discharge.status === "Initiated" && (
                          <button
                            onClick={() => openFinaliseModal(discharge)}
                            className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs"
                          >
                            Finalise
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-3 p-4 border-t border-slate-200">
          <p className="text-sm text-slate-500">
            Page {pagination.currentPage || 1} of {pagination.totalPages || 1}
          </p>

          <div className="flex gap-2">
            <button
              disabled={!pagination.hasPrevPage || loading}
              onClick={() => setCurrentPage((prev) => prev - 1)}
              className="px-3 py-2 border rounded-lg text-sm disabled:opacity-40"
            >
              Previous
            </button>

            <button
              disabled={!pagination.hasNextPage || loading}
              onClick={() => setCurrentPage((prev) => prev + 1)}
              className="px-3 py-2 border rounded-lg text-sm disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Initiate Discharge Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b">
              <h2 className="text-lg font-semibold text-slate-800">
                Initiate Patient Discharge
              </h2>

              <button onClick={() => setShowModal(false)}>
                <FiX size={20} />
              </button>
            </div>

            <form onSubmit={handleInitiate} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Select Active Admission
                </label>

                <select
                  value={form.admission}
                  onChange={(e) =>
                    setForm({ ...form, admission: e.target.value })
                  }
                  className="w-full border rounded-lg px-3 py-2.5 text-sm"
                  required
                >
                  <option value="">Choose patient admission</option>

                  {admissions.map((admission) => (
                    <option key={admission._id} value={admission._id}>
                      {admission.patient?.name} (
                      {admission.patient?.uhid}) - Bed:{" "}
                      {admission.bed?.bedNumber}
                    </option>
                  ))}
                </select>

                {admissions.length === 0 && (
                  <p className="text-xs text-red-500 mt-1">
                    No active admissions available.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Diagnosis
                </label>

                <input
                  value={form.diagnosis}
                  onChange={(e) =>
                    setForm({ ...form, diagnosis: e.target.value })
                  }
                  placeholder="Enter final diagnosis"
                  className="w-full border rounded-lg px-3 py-2.5 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Discharge Summary
                </label>

                <textarea
                  value={form.summary}
                  onChange={(e) =>
                    setForm({ ...form, summary: e.target.value })
                  }
                  rows="3"
                  placeholder="Enter treatment and discharge summary"
                  className="w-full border rounded-lg px-3 py-2.5 text-sm resize-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Advice
                </label>

                <textarea
                  value={form.advice}
                  onChange={(e) =>
                    setForm({ ...form, advice: e.target.value })
                  }
                  rows="2"
                  placeholder="Enter medication and care instructions"
                  className="w-full border rounded-lg px-3 py-2.5 text-sm resize-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Follow-up
                </label>

                <input
                  type="date"
                  value={form.followUp}
                  onChange={(e) =>
                    setForm({ ...form, followUp: e.target.value })
                  }
                  className="w-full border rounded-lg px-3 py-2.5 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border rounded-lg text-sm"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || admissions.length === 0}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm disabled:opacity-50"
                >
                  {saving ? "Submitting..." : "Initiate Discharge"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Discharge Details Modal */}
      {showDetails && selectedDischarge && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-5 border-b">
              <h2 className="text-lg font-semibold">Discharge Details</h2>
              <button onClick={() => setShowDetails(false)}>
                <FiX size={20} />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm">
              <div>
                <p className="text-slate-500">Patient</p>
                <p className="font-medium">
                  {selectedDischarge.patient?.name || "N/A"}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Diagnosis</p>
                <p className="font-medium">{selectedDischarge.diagnosis}</p>
              </div>

              <div>
                <p className="text-slate-500">Discharge Summary</p>
                <p>{selectedDischarge.summary}</p>
              </div>

              <div>
                <p className="text-slate-500">Advice</p>
                <p>{selectedDischarge.advice}</p>
              </div>

              <div>
                <p className="text-slate-500">Follow-up</p>
                <p>{formatDate(selectedDischarge.followUp)}</p>
              </div>

              <div>
                <p className="text-slate-500">Status</p>
                <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${statusStyle(selectedDischarge.status)}`}>
                  {selectedDischarge.status}
                </span>
              </div>

              {selectedDischarge.overrideUsed && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <p className="font-medium text-yellow-800">
                    Admin Override Used
                  </p>
                  <p className="text-yellow-700 mt-1">
                    {selectedDischarge.overrideReason}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Finalise Discharge Modal */}
      {showFinaliseModal && finaliseTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="flex justify-between items-center p-5 border-b">
              <h2 className="text-lg font-semibold">
                Finalise Discharge
              </h2>

              <button onClick={() => setShowFinaliseModal(false)}>
                <FiX size={20} />
              </button>
            </div>

            <form onSubmit={handleFinalise} className="p-5 space-y-4">
              <p className="text-sm text-slate-600">
                Confirm final discharge of this patient. The backend will
                verify any outstanding bill balance before completion.
              </p>

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={overrideUsed}
                  onChange={(e) => {
                    setOverrideUsed(e.target.checked);
                    setOverrideReason("");
                  }}
                  className="rounded"
                />
                Use Admin Override
              </label>

              {overrideUsed && (
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Override Reason
                  </label>

                  <textarea
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    rows="3"
                    placeholder="Enter reason for overriding outstanding balance..."
                    className="w-full border rounded-lg px-3 py-2.5 text-sm resize-none"
                    required
                  />
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowFinaliseModal(false)}
                  className="px-4 py-2 border rounded-lg text-sm"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm disabled:opacity-50"
                >
                  {saving ? "Finalising..." : "Confirm Discharge"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Discharges;
