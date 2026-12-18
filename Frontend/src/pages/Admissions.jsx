
import { useCallback, useEffect, useState } from "react";
import { FiPlus, FiSearch, FiX } from "react-icons/fi";
import toast from "react-hot-toast";
import api from "../services/api";
import {
  getAdmissions,
  createAdmission,
} from "../services/admissionService";

const Admissions = () => {
  // Admission listing states
  const [admissions, setAdmissions] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  // Search states
  const [patientSearch, setPatientSearch] = useState("");
  const [doctorSearch, setDoctorSearch] = useState("");
  const [bedSearch, setBedSearch] = useState("");

  const [patientResults, setPatientResults] = useState([]);
  const [doctorResults, setDoctorResults] = useState([]);
  const [bedResults, setBedResults] = useState([]);

  const [selectedPatient, setSelectedPatient] = useState(null);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedBed, setSelectedBed] = useState(null);

  const [searchingPatients, setSearchingPatients] = useState(false);
  const [searchingDoctors, setSearchingDoctors] = useState(false);
  const [searchingBeds, setSearchingBeds] = useState(false);

  // Admission form
  const initialForm = {
    patient: "",
    doctor: "",
    bed: "",
    department: "",
    admissionDate: new Date().toISOString().slice(0, 10),
    reason: "",
  };

  const [form, setForm] = useState(initialForm);

  // Fetch admissions
  const fetchAdmissions = useCallback(async () => {
    try {
      setLoading(true);

      const response = await getAdmissions({
        page: currentPage,
        search,
        status,
      });

      setAdmissions(response.data || []);
      setPagination(response.pagination || {});
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to fetch admissions"
      );
    } finally {
      setLoading(false);
    }
  }, [currentPage, search, status]);

  useEffect(() => {
    fetchAdmissions();
  }, [fetchAdmissions]);

  // Search patients
  const searchPatients = async (query) => {
    if (query.trim().length < 2) {
      setPatientResults([]);
      return;
    }

    try {
      setSearchingPatients(true);

      const response = await api.get("/patients", {
        params: {
          search: query,
          page: 1,
          limit: 10,
        },
      });

      const activePatients = (response.data.patients || []).filter(
        (patient) => patient.isActive !== false
      );

      setPatientResults(activePatients);
    } catch (error) {
      toast.error("Failed to search patients");
    } finally {
      setSearchingPatients(false);
    }
  };

  // Search doctors
  const searchDoctors = async (query) => {
    if (query.trim().length < 2) {
      setDoctorResults([]);
      return;
    }

    try {
      setSearchingDoctors(true);

      const response = await api.get("/doctors", {
        params: {
          search: query,
          page: 1,
          status: "active",
        },
      });

      setDoctorResults(response.data.data || []);
    } catch (error) {
      toast.error("Failed to search doctors");
    } finally {
      setSearchingDoctors(false);
    }
  };

  // Search available beds
  const searchBeds = async (query) => {
    if (query.trim().length < 2) {
      setBedResults([]);
      return;
    }

    try {
      setSearchingBeds(true);

      const response = await api.get("/beds", {
        params: {
          search: query,
          page: 1,
          status: "Available",
        },
      });

      setBedResults(response.data.data || []);
    } catch (error) {
      toast.error("Failed to search available beds");
    } finally {
      setSearchingBeds(false);
    }
  };

  // Patient search debounce
  useEffect(() => {
    if (!showModal || selectedPatient) return;

    const timer = setTimeout(() => {
      searchPatients(patientSearch);
    }, 300);

    return () => clearTimeout(timer);
  }, [patientSearch, selectedPatient, showModal]);

  // Doctor search debounce
  useEffect(() => {
    if (!showModal || selectedDoctor) return;

    const timer = setTimeout(() => {
      searchDoctors(doctorSearch);
    }, 300);

    return () => clearTimeout(timer);
  }, [doctorSearch, selectedDoctor, showModal]);

  // Bed search debounce
  useEffect(() => {
    if (!showModal || selectedBed) return;

    const timer = setTimeout(() => {
      searchBeds(bedSearch);
    }, 300);

    return () => clearTimeout(timer);
  }, [bedSearch, selectedBed, showModal]);

  // Open admission modal
  const openModal = () => {
    setForm({
      ...initialForm,
      admissionDate: new Date().toISOString().slice(0, 10),
    });

    setPatientSearch("");
    setDoctorSearch("");
    setBedSearch("");

    setPatientResults([]);
    setDoctorResults([]);
    setBedResults([]);

    setSelectedPatient(null);
    setSelectedDoctor(null);
    setSelectedBed(null);

    setShowModal(true);
  };

  // Select patient
  const handlePatientSelect = (patient) => {
    setSelectedPatient(patient);
    setPatientSearch(`${patient.name} (${patient.uhid})`);
    setPatientResults([]);

    setForm((prev) => ({
      ...prev,
      patient: patient._id,
    }));
  };

  // Select doctor
  const handleDoctorSelect = (doctor) => {
    setSelectedDoctor(doctor);
    setDoctorSearch(`${doctor.name} (${doctor.department})`);
    setDoctorResults([]);

    setForm((prev) => ({
      ...prev,
      doctor: doctor._id,
      department: doctor.department || "",
    }));
  };

  // Select bed
  const handleBedSelect = (bed) => {
    setSelectedBed(bed);
    setBedSearch(`${bed.bedNumber} (${bed.ward})`);
    setBedResults([]);

    setForm((prev) => ({
      ...prev,
      bed: bed._id,
    }));
  };

  // Create admission
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !form.patient ||
      !form.doctor ||
      !form.bed ||
      !form.department ||
      !form.admissionDate ||
      !form.reason.trim()
    ) {
      toast.error("Please fill all required fields");
      return;
    }

    try {
      setSaving(true);

      await createAdmission(form);

      toast.success("Patient admitted successfully");

      setShowModal(false);

      if (currentPage !== 1) {
        setCurrentPage(1);
      } else {
        fetchAdmissions();
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to create admission"
      );
    } finally {
      setSaving(false);
    }
  };

  // Date formatting
  const formatDate = (date) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleDateString("en-IN");
  };

  const statusStyle = (value) =>
    value === "Admitted"
      ? "bg-green-100 text-green-700"
      : "bg-gray-100 text-gray-700";

  const totalAdmissions = pagination.totalRecords || 0;

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Admission Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage patient admissions and bed allocation.
          </p>
        </div>

        <button
          onClick={openModal}
          className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium"
        >
          <FiPlus /> New Admission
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
              placeholder="Search patient, UHID or doctor..."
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
            <option value="">All Admissions</option>
            <option value="Admitted">Admitted</option>
            <option value="Discharged">Discharged</option>
          </select>
        </div>
      </div>

      {/* Admissions Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <h2 className="font-semibold text-slate-800">
            Patient Admissions
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {totalAdmissions} total admissions
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-3 font-medium">Patient</th>
                <th className="px-5 py-3 font-medium">UHID</th>
                <th className="px-5 py-3 font-medium">Doctor</th>
                <th className="px-5 py-3 font-medium">Bed</th>
                <th className="px-5 py-3 font-medium">Admission Date</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center py-10 text-slate-500">
                    Loading admissions...
                  </td>
                </tr>
              ) : admissions.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-10 text-slate-500">
                    No admissions found.
                  </td>
                </tr>
              ) : (
                admissions.map((admission) => (
                  <tr key={admission._id} className="hover:bg-slate-50">
                    <td className="px-5 py-4 font-medium text-slate-800">
                      {admission.patient?.name || "N/A"}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {admission.patient?.uhid || "N/A"}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {admission.doctor?.name || "N/A"}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {admission.bed?.bedNumber || "N/A"}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {formatDate(admission.admissionDate)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusStyle(admission.status)}`}
                      >
                        {admission.status}
                      </span>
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

      {/* Admission Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">

            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b">
              <h2 className="text-lg font-semibold text-slate-800">
                New Patient Admission
              </h2>

              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-500 hover:text-slate-800"
              >
                <FiX size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">

              {/* Patient Search */}
              <div className="relative">
                <label className="block text-sm font-medium mb-1">
                  Search Patient
                </label>

                <input
                  type="text"
                  value={patientSearch}
                  onChange={(e) => {
                    setPatientSearch(e.target.value);
                    setSelectedPatient(null);
                    setPatientResults([]);

                    setForm((prev) => ({
                      ...prev,
                      patient: "",
                    }));
                  }}
                  placeholder="Search by name, UHID or phone..."
                  className="w-full border rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  autoComplete="off"
                  required={!selectedPatient}
                />

                {searchingPatients && (
                  <p className="text-xs text-slate-500 mt-1">
                    Searching patients...
                  </p>
                )}

                {!selectedPatient && patientSearch.trim().length >= 2 && (
                  <div className="absolute z-30 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                    {patientResults.length > 0 ? (
                      patientResults.map((patient) => (
                        <button
                          type="button"
                          key={patient._id}
                          onClick={() => handlePatientSelect(patient)}
                          className="w-full text-left px-3 py-2.5 hover:bg-blue-50 border-b last:border-0"
                        >
                          <p className="text-sm font-medium text-slate-800">
                            {patient.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            UHID: {patient.uhid} | Phone: {patient.phone}
                          </p>
                        </button>
                      ))
                    ) : !searchingPatients ? (
                      <p className="p-3 text-sm text-slate-500">
                        No active patients found.
                      </p>
                    ) : null}
                  </div>
                )}

                {selectedPatient && (
                  <p className="text-xs text-green-600 mt-1">
                    Selected: {selectedPatient.name}
                  </p>
                )}
              </div>

              {/* Doctor Search */}
              <div className="relative">
                <label className="block text-sm font-medium mb-1">
                  Search Doctor
                </label>

                <input
                  type="text"
                  value={doctorSearch}
                  onChange={(e) => {
                    setDoctorSearch(e.target.value);
                    setSelectedDoctor(null);
                    setDoctorResults([]);

                    setForm((prev) => ({
                      ...prev,
                      doctor: "",
                      department: "",
                    }));
                  }}
                  placeholder="Search by doctor name, department or speciality..."
                  className="w-full border rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  autoComplete="off"
                  required={!selectedDoctor}
                />

                {searchingDoctors && (
                  <p className="text-xs text-slate-500 mt-1">
                    Searching doctors...
                  </p>
                )}

                {!selectedDoctor && doctorSearch.trim().length >= 2 && (
                  <div className="absolute z-30 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                    {doctorResults.length > 0 ? (
                      doctorResults.map((doctor) => (
                        <button
                          type="button"
                          key={doctor._id}
                          onClick={() => handleDoctorSelect(doctor)}
                          className="w-full text-left px-3 py-2.5 hover:bg-blue-50 border-b last:border-0"
                        >
                          <p className="text-sm font-medium text-slate-800">
                            {doctor.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {doctor.department} | {doctor.speciality}
                          </p>
                        </button>
                      ))
                    ) : !searchingDoctors ? (
                      <p className="p-3 text-sm text-slate-500">
                        No active doctors found.
                      </p>
                    ) : null}
                  </div>
                )}

                {selectedDoctor && (
                  <p className="text-xs text-green-600 mt-1">
                    Selected: {selectedDoctor.name}
                  </p>
                )}
              </div>

              {/* Department */}
              <div>
                <label className="block text-sm font-medium mb-1">
                  Department
                </label>

                <input
                  value={form.department}
                  readOnly
                  placeholder="Select a doctor first"
                  className="w-full border rounded-lg px-3 py-2.5 text-sm bg-slate-50"
                />
              </div>

              {/* Bed Search */}
              <div className="relative">
                <label className="block text-sm font-medium mb-1">
                  Search Available Bed
                </label>

                <input
                  type="text"
                  value={bedSearch}
                  onChange={(e) => {
                    setBedSearch(e.target.value);
                    setSelectedBed(null);
                    setBedResults([]);

                    setForm((prev) => ({
                      ...prev,
                      bed: "",
                    }));
                  }}
                  placeholder="Search by bed number or ward..."
                  className="w-full border rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  autoComplete="off"
                  required={!selectedBed}
                />

                {searchingBeds && (
                  <p className="text-xs text-slate-500 mt-1">
                    Searching available beds...
                  </p>
                )}

                {!selectedBed && bedSearch.trim().length >= 2 && (
                  <div className="absolute z-30 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                    {bedResults.length > 0 ? (
                      bedResults.map((bed) => (
                        <button
                          type="button"
                          key={bed._id}
                          onClick={() => handleBedSelect(bed)}
                          className="w-full text-left px-3 py-2.5 hover:bg-blue-50 border-b last:border-0"
                        >
                          <p className="text-sm font-medium text-slate-800">
                            {bed.bedNumber}
                          </p>
                          <p className="text-xs text-slate-500">
                            {bed.ward} | {bed.bedType} | {bed.status}
                          </p>
                        </button>
                      ))
                    ) : !searchingBeds ? (
                      <p className="p-3 text-sm text-slate-500">
                        No available beds found.
                      </p>
                    ) : null}
                  </div>
                )}

                {selectedBed && (
                  <p className="text-xs text-green-600 mt-1">
                    Selected: {selectedBed.bedNumber}
                  </p>
                )}
              </div>

              {/* Admission Date */}
              <div>
                <label className="block text-sm font-medium mb-1">
                  Admission Date
                </label>

                <input
                  type="date"
                  value={form.admissionDate}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      admissionDate: e.target.value,
                    })
                  }
                  className="w-full border rounded-lg px-3 py-2.5 text-sm"
                  required
                />
              </div>

              {/* Admission Reason */}
              <div>
                <label className="block text-sm font-medium mb-1">
                  Admission Reason
                </label>

                <textarea
                  value={form.reason}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      reason: e.target.value,
                    })
                  }
                  rows="3"
                  placeholder="Enter reason for admission"
                  className="w-full border rounded-lg px-3 py-2.5 text-sm resize-none"
                  required
                />
              </div>

              {/* Actions */}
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
                  disabled={
                    saving ||
                    !selectedPatient ||
                    !selectedDoctor ||
                    !selectedBed
                  }
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm disabled:opacity-50"
                >
                  {saving ? "Admitting..." : "Create Admission"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Admissions;
