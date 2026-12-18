
import { useEffect, useState } from "react";
import {
    FiPlus,
    FiSearch,
    FiX,
    FiRefreshCw,
    FiChevronLeft,
    FiChevronRight,
} from "react-icons/fi";
import toast from "react-hot-toast";

import api from "../services/api";
import {
    getAppointments,
    createAppointment,
    updateAppointmentStatus,
} from "../services/appointmentService";

const statuses = [
    "Booked",
    "Confirmed",
    "Checked-in",
    "Completed",
    "Cancelled",
];

const initialFormData = {
    patient: "",
    doctor: "",
    department: "",
    date: "",
    time: "",
    reason: "",
};

const Appointment = () => {
    const [appointments, setAppointments] = useState([]);

    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");

    const [currentPage, setCurrentPage] = useState(1);
    const [pagination, setPagination] = useState({
        totalRecords: 0,
        totalPages: 0,
        currentPage: 1,
        limit: 10,
    });

    const [submitting, setSubmitting] = useState(false);
    const [updatingId, setUpdatingId] = useState(null);

    // Patient searchable dropdown states
    const [patientSearch, setPatientSearch] = useState("");
    const [patientResults, setPatientResults] = useState([]);
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [patientLoading, setPatientLoading] = useState(false);
    const [showPatientResults, setShowPatientResults] = useState(false);

    // Department states
    const [departments, setDepartments] = useState([]);
    const [departmentLoading, setDepartmentLoading] = useState(false);

    // Doctor searchable dropdown states
    const [doctorSearch, setDoctorSearch] = useState("");
    const [doctorResults, setDoctorResults] = useState([]);
    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [doctorLoading, setDoctorLoading] = useState(false);
    const [showDoctorResults, setShowDoctorResults] = useState(false);

    const [formData, setFormData] = useState(initialFormData);

    // Fetch appointments with server-side pagination
    const fetchAppointments = async () => {
        try {
            setLoading(true);

            const response = await getAppointments({
                search: search.trim(),
                status: statusFilter,
                page: currentPage,
            });

            setAppointments(response.appointments || []);

            setPagination(
                response.pagination || {
                    totalRecords: 0,
                    totalPages: 0,
                    currentPage: 1,
                    limit: 10,
                }
            );
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to load appointments"
            );
        } finally {
            setLoading(false);
        }
    };

    // Fetch departments from backend
    const fetchDepartments = async () => {
        try {
            setDepartmentLoading(true);

            const response = await api.get("/doctors/departments");

            setDepartments(response.data.data || []);
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to load departments"
            );
        } finally {
            setDepartmentLoading(false);
        }
    };

    // Search patients with debounce
    useEffect(() => {
        if (patientSearch.trim().length < 2) {
            setPatientResults([]);
            setPatientLoading(false);
            return;
        }

        const timer = setTimeout(async () => {
            try {
                setPatientLoading(true);

                const response = await api.get("/patients", {
                    params: {
                        search: patientSearch.trim(),
                        page: 1,
                        limit: 5,
                    },
                });

                const results = response.data.patients || [];

                setPatientResults(
                    results.filter((patient) => patient.isActive)
                );

                setShowPatientResults(true);
            } catch (error) {
                toast.error("Failed to search patients");
            } finally {
                setPatientLoading(false);
            }
        }, 350);

        return () => clearTimeout(timer);
    }, [patientSearch]);

    // Search doctors according to selected department
    useEffect(() => {
        if (!formData.department || doctorSearch.trim().length < 2) {
            setDoctorResults([]);
            setDoctorLoading(false);
            return;
        }

        let cancelled = false;

        const timer = setTimeout(async () => {
            try {
                setDoctorLoading(true);

                const response = await api.get("/doctors", {
                    params: {
                        department: formData.department,
                        search: doctorSearch.trim(),
                        status: "active",
                        availableOnly: true,
                        page: 1,
                    },
                });

                if (!cancelled) {
                    setDoctorResults(response.data.data || []);
                    setShowDoctorResults(true);
                }
            } catch (error) {
                if (!cancelled) {
                    toast.error(
                        error.response?.data?.message ||
                        "Failed to search doctors"
                    );
                }
            } finally {
                if (!cancelled) {
                    setDoctorLoading(false);
                }
            }
        }, 350);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [doctorSearch, formData.department]);

    // Fetch appointments whenever filters or page change
    useEffect(() => {
        fetchAppointments();
    }, [search, statusFilter, currentPage]);

    // General form input handler
    const handleInputChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // Open booking modal
    const handleOpenForm = async () => {
        setFormData({ ...initialFormData });

        // Reset patient selection
        setPatientSearch("");
        setPatientResults([]);
        setSelectedPatient(null);
        setShowPatientResults(false);

        // Reset department and doctor selection
        setDepartments([]);
        setDoctorSearch("");
        setDoctorResults([]);
        setSelectedDoctor(null);
        setShowDoctorResults(false);

        setShowForm(true);

        await fetchDepartments();
    };

    // Close booking modal
    const handleCloseForm = () => {
        setShowForm(false);
        setFormData({ ...initialFormData });

        setPatientSearch("");
        setPatientResults([]);
        setSelectedPatient(null);
        setShowPatientResults(false);

        setDoctorSearch("");
        setDoctorResults([]);
        setSelectedDoctor(null);
        setShowDoctorResults(false);
    };

    // Patient selection
    const handlePatientSelect = (patient) => {
        setSelectedPatient(patient);

        setFormData((prev) => ({
            ...prev,
            patient: patient._id,
        }));

        setPatientSearch("");
        setPatientResults([]);
        setShowPatientResults(false);
    };

    // Clear patient selection
    const handlePatientClear = () => {
        setSelectedPatient(null);

        setFormData((prev) => ({
            ...prev,
            patient: "",
        }));

        setPatientSearch("");
        setPatientResults([]);
        setShowPatientResults(false);
    };

    // Department selection
    const handleDepartmentChange = (e) => {
        const department = e.target.value;

        setFormData((prev) => ({
            ...prev,
            department,
            doctor: "",
        }));

        // Reset previous doctor selection
        setSelectedDoctor(null);
        setDoctorSearch("");
        setDoctorResults([]);
        setShowDoctorResults(false);
    };

    // Doctor selection
    const handleDoctorSelect = (doctor) => {
        setSelectedDoctor(doctor);

        setFormData((prev) => ({
            ...prev,
            doctor: doctor._id,
        }));

        setDoctorSearch("");
        setDoctorResults([]);
        setShowDoctorResults(false);
    };

    // Clear doctor selection
    const handleDoctorClear = () => {
        setSelectedDoctor(null);

        setFormData((prev) => ({
            ...prev,
            doctor: "",
        }));

        setDoctorSearch("");
        setDoctorResults([]);
        setShowDoctorResults(false);
    };

    // Create appointment
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.patient || !selectedPatient) {
            toast.error("Please select a patient");
            return;
        }

        if (!formData.department) {
            toast.error("Please select a department");
            return;
        }

        if (!formData.doctor || !selectedDoctor) {
            toast.error("Please select a doctor");
            return;
        }

        if (selectedDoctor.department !== formData.department) {
            toast.error("Selected doctor does not belong to this department");
            return;
        }

        if (
            !formData.date ||
            !formData.time ||
            !formData.reason.trim()
        ) {
            toast.error("Please fill all appointment details");
            return;
        }

        try {
            setSubmitting(true);

            await createAppointment(formData);

            toast.success("Appointment booked successfully");

            handleCloseForm();

            if (currentPage !== 1) {
                setCurrentPage(1);
            } else {
                fetchAppointments();
            }
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to book appointment"
            );
        } finally {
            setSubmitting(false);
        }
    };

    // Update appointment status
    const handleStatusChange = async (id, status) => {
        try {
            setUpdatingId(id);

            await updateAppointmentStatus(id, status);

            toast.success("Appointment status updated");

            fetchAppointments();
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to update status"
            );
        } finally {
            setUpdatingId(null);
        }
    };

    // Search filter handler
    const handleSearchChange = (value) => {
        setSearch(value);
        setCurrentPage(1);
    };

    // Status filter handler
    const handleStatusFilterChange = (value) => {
        setStatusFilter(value);
        setCurrentPage(1);
    };

    // Status badge styling
    const getStatusStyle = (status) => {
        const styles = {
            Booked: "bg-blue-100 text-blue-700",
            Confirmed: "bg-indigo-100 text-indigo-700",
            "Checked-in": "bg-amber-100 text-amber-700",
            Completed: "bg-green-100 text-green-700",
            Cancelled: "bg-red-100 text-red-700",
        };

        return styles[status] || "bg-slate-100 text-slate-700";
    };

    // Format date
    const formatDate = (date) => {
        if (!date) return "-";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    return (
        <div className="space-y-6">

            {/* Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">
                        Appointments
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Manage patient appointments and consultation schedules.
                    </p>
                </div>

                <button
                    onClick={handleOpenForm}
                    className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                >
                    <FiPlus size={18} />
                    Book Appointment
                </button>
            </div>

            {/* Filters */}
            <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                    <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />

                    <input
                        type="text"
                        placeholder="Search patient, UHID, doctor..."
                        value={search}
                        onChange={(e) => handleSearchChange(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
                    />
                </div>

                <select
                    value={statusFilter}
                    onChange={(e) =>
                        handleStatusFilterChange(e.target.value)
                    }
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500"
                >
                    <option value="">All Statuses</option>

                    {statuses.map((status) => (
                        <option key={status} value={status}>
                            {status}
                        </option>
                    ))}
                </select>

                <button
                    onClick={fetchAppointments}
                    className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50"
                >
                    <FiRefreshCw size={16} />
                    Refresh
                </button>
            </div>

            {/* Appointment Table */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                            <tr>
                                <th className="px-5 py-4">Patient</th>
                                <th className="px-5 py-4">Doctor</th>
                                <th className="px-5 py-4">Department</th>
                                <th className="px-5 py-4">Date & Time</th>
                                <th className="px-5 py-4">Status</th>
                                <th className="px-5 py-4">Update Status</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td
                                        colSpan="6"
                                        className="px-5 py-10 text-center text-slate-500"
                                    >
                                        Loading appointments...
                                    </td>
                                </tr>
                            ) : appointments.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan="6"
                                        className="px-5 py-10 text-center text-slate-500"
                                    >
                                        No appointments found.
                                    </td>
                                </tr>
                            ) : (
                                appointments.map((appointment) => (
                                    <tr
                                        key={appointment._id}
                                        className="hover:bg-slate-50"
                                    >
                                        <td className="px-5 py-4">
                                            <p className="font-medium text-slate-800">
                                                {appointment.patient?.name || "N/A"}
                                            </p>

                                            <p className="text-xs text-slate-500">
                                                {appointment.patient?.uhid || ""}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4 text-slate-700">
                                            {appointment.doctor?.name || "N/A"}
                                        </td>

                                        <td className="px-5 py-4 text-slate-600">
                                            {appointment.department || "-"}
                                        </td>

                                        <td className="px-5 py-4">
                                            <p className="text-slate-700">
                                                {formatDate(appointment.date)}
                                            </p>

                                            <p className="text-xs text-slate-500">
                                                {appointment.time}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4">
                                            <span
                                                className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusStyle(
                                                    appointment.status
                                                )}`}
                                            >
                                                {appointment.status}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4">
                                            {["Completed", "Cancelled"].includes(
                                                appointment.status
                                            ) ? (
                                                <span className="text-xs text-slate-400">
                                                    Final status
                                                </span>
                                            ) : (
                                                <select
                                                    value={appointment.status}
                                                    disabled={
                                                        updatingId === appointment._id
                                                    }
                                                    onChange={(e) =>
                                                        handleStatusChange(
                                                            appointment._id,
                                                            e.target.value
                                                        )
                                                    }
                                                    className="max-w-36 rounded-md border border-slate-200 px-2 py-1.5 text-xs outline-none focus:border-blue-500 disabled:opacity-50"
                                                >
                                                    {statuses.map((status) => (
                                                        <option
                                                            key={status}
                                                            value={status}
                                                        >
                                                            {status}
                                                        </option>
                                                    ))}
                                                </select>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-slate-500">
                        Showing{" "}
                        {pagination.totalRecords === 0
                            ? 0
                            : (currentPage - 1) * 10 + 1}
                        {" - "}
                        {Math.min(
                            currentPage * 10,
                            pagination.totalRecords
                        )}
                        {" of "}
                        {pagination.totalRecords} appointments
                    </p>

                    <div className="flex items-center gap-2">
                        <button
                            disabled={currentPage <= 1 || loading}
                            onClick={() =>
                                setCurrentPage((prev) => prev - 1)
                            }
                            className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <FiChevronLeft />
                            Previous
                        </button>

                        <span className="text-sm text-slate-600">
                            Page {currentPage} of {pagination.totalPages || 1}
                        </span>

                        <button
                            disabled={
                                currentPage >= pagination.totalPages ||
                                loading
                            }
                            onClick={() =>
                                setCurrentPage((prev) => prev + 1)
                            }
                            className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Next
                            <FiChevronRight />
                        </button>
                    </div>
                </div>
            </div>

            {/* Booking Modal */}
            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white shadow-xl">

                        {/* Modal Header */}
                        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                            <div>
                                <h2 className="text-lg font-semibold text-slate-800">
                                    Book Appointment
                                </h2>

                                <p className="text-xs text-slate-500">
                                    Enter appointment details below.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={handleCloseForm}
                                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                            >
                                <FiX size={20} />
                            </button>
                        </div>

                        <form
                            onSubmit={handleSubmit}
                            className="space-y-4 p-6"
                        >

                            {/* Patient Selection */}
                            <div className="relative">
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                    Patient *
                                </label>

                                {selectedPatient ? (
                                    <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 p-3">
                                        <div>
                                            <p className="text-sm font-semibold text-slate-800">
                                                {selectedPatient.name}
                                            </p>

                                            <p className="text-xs text-slate-500">
                                                {selectedPatient.uhid} · {selectedPatient.phone}
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={handlePatientClear}
                                            className="rounded-md p-2 text-slate-500 hover:bg-blue-100"
                                        >
                                            <FiX size={18} />
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        <div className="relative">
                                            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />

                                            <input
                                                type="text"
                                                value={patientSearch}
                                                onChange={(e) => {
                                                    setPatientSearch(e.target.value);
                                                    setShowPatientResults(true);
                                                }}
                                                onFocus={() =>
                                                    setShowPatientResults(true)
                                                }
                                                placeholder="Search by patient name, UHID or phone..."
                                                className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
                                            />
                                        </div>

                                        {showPatientResults &&
                                            patientSearch.trim().length >= 2 && (
                                                <div className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                                                    {patientLoading ? (
                                                        <p className="p-3 text-sm text-slate-500">
                                                            Searching patients...
                                                        </p>
                                                    ) : patientResults.length > 0 ? (
                                                        patientResults.map((patient) => (
                                                            <button
                                                                type="button"
                                                                key={patient._id}
                                                                onClick={() =>
                                                                    handlePatientSelect(patient)
                                                                }
                                                                className="w-full border-b border-slate-100 px-4 py-3 text-left hover:bg-blue-50"
                                                            >
                                                                <p className="text-sm font-medium text-slate-800">
                                                                    {patient.name}
                                                                </p>

                                                                <p className="text-xs text-slate-500">
                                                                    {patient.uhid} · {patient.phone}
                                                                </p>
                                                            </button>
                                                        ))
                                                    ) : (
                                                        <p className="p-3 text-sm text-slate-500">
                                                            No active patients found.
                                                        </p>
                                                    )}
                                                </div>
                                            )}

                                        <p className="mt-1 text-xs text-slate-400">
                                            Type at least 2 characters to search.
                                        </p>
                                    </>
                                )}
                            </div>

                            {/* Department Selection */}
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                    Department *
                                </label>

                                <select
                                    name="department"
                                    value={formData.department}
                                    onChange={handleDepartmentChange}
                                    required
                                    disabled={departmentLoading}
                                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 disabled:opacity-60"
                                >
                                    <option value="">
                                        {departmentLoading
                                            ? "Loading departments..."
                                            : "Select Department"}
                                    </option>

                                    {departments.map((department) => (
                                        <option
                                            key={department}
                                            value={department}
                                        >
                                            {department}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Doctor Searchable Selection */}
                            <div className="relative">
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                    Doctor *
                                </label>

                                {selectedDoctor ? (
                                    <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 p-3">
                                        <div>
                                            <p className="text-sm font-semibold text-slate-800">
                                                {selectedDoctor.name}
                                            </p>

                                            <p className="text-xs text-slate-500">
                                                {selectedDoctor.speciality} · {selectedDoctor.department}
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={handleDoctorClear}
                                            className="rounded-md p-2 text-slate-500 hover:bg-blue-100"
                                        >
                                            <FiX size={18} />
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        <div className="relative">
                                            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />

                                            <input
                                                type="text"
                                                value={doctorSearch}
                                                onChange={(e) => {
                                                    setDoctorSearch(e.target.value);
                                                    setShowDoctorResults(true);
                                                }}
                                                onFocus={() =>
                                                    setShowDoctorResults(true)
                                                }
                                                disabled={!formData.department}
                                                placeholder={
                                                    formData.department
                                                        ? "Search doctor by name or speciality..."
                                                        : "First select a department"
                                                }
                                                className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-slate-50"
                                            />
                                        </div>

                                        {showDoctorResults &&
                                            formData.department &&
                                            doctorSearch.trim().length >= 2 && (
                                                <div className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                                                    {doctorLoading ? (
                                                        <p className="p-3 text-sm text-slate-500">
                                                            Searching doctors...
                                                        </p>
                                                    ) : doctorResults.length > 0 ? (
                                                        doctorResults.map((doctor) => (
                                                            <button
                                                                type="button"
                                                                key={doctor._id}
                                                                onClick={() =>
                                                                    handleDoctorSelect(doctor)
                                                                }
                                                                className="w-full border-b border-slate-100 px-4 py-3 text-left hover:bg-blue-50"
                                                            >
                                                                <p className="text-sm font-medium text-slate-800">
                                                                    {doctor.name}
                                                                </p>

                                                                <p className="text-xs text-slate-500">
                                                                    {doctor.speciality} · {doctor.department}
                                                                </p>
                                                            </button>
                                                        ))
                                                    ) : (
                                                        <p className="p-3 text-sm text-slate-500">
                                                            No available doctors found in this department.
                                                        </p>
                                                    )}
                                                </div>
                                            )}

                                        <p className="mt-1 text-xs text-slate-400">
                                            Type at least 2 characters to search.
                                        </p>
                                    </>
                                )}
                            </div>

                            {/* Date and Time */}
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                        Appointment Date *
                                    </label>

                                    <input
                                        type="date"
                                        name="date"
                                        value={formData.date}
                                        onChange={handleInputChange}
                                        min={new Date().toLocaleDateString("en-CA")}
                                        required
                                        className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                        Appointment Time *
                                    </label>

                                    <input
                                        type="time"
                                        name="time"
                                        value={formData.time}
                                        onChange={handleInputChange}
                                        required
                                        className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                                    />
                                </div>
                            </div>

                            {/* Reason */}
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                    Reason for Visit *
                                </label>

                                <textarea
                                    name="reason"
                                    value={formData.reason}
                                    onChange={handleInputChange}
                                    required
                                    rows="3"
                                    placeholder="Enter reason for appointment..."
                                    className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                                />
                            </div>

                            {/* Actions */}
                            <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                                <button
                                    type="button"
                                    onClick={handleCloseForm}
                                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={
                                        submitting ||
                                        !selectedPatient ||
                                        !selectedDoctor ||
                                        !formData.department
                                    }
                                    className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {submitting
                                        ? "Booking..."
                                        : "Book Appointment"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Appointment;
