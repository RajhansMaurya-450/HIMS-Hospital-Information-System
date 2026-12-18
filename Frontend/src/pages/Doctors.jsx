
import { useEffect, useState } from "react";
import {
    FiPlus,
    FiSearch,
    FiRefreshCw,
    FiEdit2,
    FiArchive,
    FiRotateCcw,
    FiX,
    FiChevronLeft,
    FiChevronRight,
    FiUserCheck,
} from "react-icons/fi";
import toast from "react-hot-toast";

import {
    getDoctors,
    createDoctor,
    updateDoctor,
    archiveDoctor,
    restoreDoctor,
} from "../services/doctorService";

const initialForm = {
    name: "",
    department: "",
    speciality: "",
    phone: "",
    available: true,
};

const Doctors = () => {
    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("active");

    const [currentPage, setCurrentPage] = useState(1);
    const [pagination, setPagination] = useState({
        totalRecords: 0,
        totalPages: 0,
        currentPage: 1,
        limit: 10,
    });

    const [showForm, setShowForm] = useState(false);
    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [formData, setFormData] = useState(initialForm);

    const [submitting, setSubmitting] = useState(false);
    const [actionLoading, setActionLoading] = useState(null);

    // Fetch doctors
    const fetchDoctors = async () => {
        try {
            setLoading(true);

            const response = await getDoctors({
                search: search.trim(),
                page: currentPage,
                status: statusFilter,
            });

            setDoctors(response.data || []);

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
                error.response?.data?.message || "Failed to load doctors"
            );
        } finally {
            setLoading(false);
        }
    };


    useEffect(() => {
        fetchDoctors();
    }, [search, statusFilter, currentPage]);

    const handleOpenAdd = () => {
        setSelectedDoctor(null);
        setFormData(initialForm);
        setShowForm(true);
    };

    const handleEdit = (doctor) => {
        setSelectedDoctor(doctor);

        setFormData({
            name: doctor.name || "",
            department: doctor.department || "",
            speciality: doctor.speciality || "",
            phone: doctor.phone || "",
            available: doctor.available,
        });

        setShowForm(true);
    };

    const handleCloseForm = () => {
        setShowForm(false);
        setSelectedDoctor(null);
        setFormData(initialForm);
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setSubmitting(true);

            if (selectedDoctor) {
                await updateDoctor(selectedDoctor._id, formData);
                toast.success("Doctor updated successfully");
            } else {
                await createDoctor(formData);
                toast.success("Doctor created successfully");
            }

            handleCloseForm();
            setCurrentPage(1);

            if (currentPage === 1) {
                fetchDoctors();
            }
        } catch (error) {
            toast.error(
                error.response?.data?.message || "Failed to save doctor"
            );
        } finally {
            setSubmitting(false);
        }
    };

    const handleDoctorAction = async (doctor) => {
        const isActive = doctor.isActive;

        const confirmed = window.confirm(
            isActive
                ? `Are you sure you want to archive Dr. ${doctor.name}?`
                : `Are you sure you want to restore Dr. ${doctor.name}?`
        );

        if (!confirmed) return;

        try {
            setActionLoading(doctor._id);

            if (isActive) {
                await archiveDoctor(doctor._id);
                toast.success("Doctor archived successfully");
            } else {
                await restoreDoctor(doctor._id);
                toast.success("Doctor restored successfully");
            }

            fetchDoctors();
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to update doctor status"
            );
        } finally {
            setActionLoading(null);
        }
    };

    const getAvailabilityStyle = (available) => {
        return available
            ? "bg-green-100 text-green-700"
            : "bg-amber-100 text-amber-700";
    };

    return (
        <div className="space-y-6">

            {/* Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">
                        Doctors
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Manage doctor profiles, departments and availability.
                    </p>
                </div>

                <button
                    onClick={handleOpenAdd}
                    className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                >
                    <FiPlus size={18} />
                    Add Doctor
                </button>
            </div>

            {/* Search and Filters */}
            <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                    <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />

                    <input
                        type="text"
                        placeholder="Search doctor, department, speciality..."
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setCurrentPage(1);
                        }}
                        className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
                    />
                </div>

                <select
                    value={statusFilter}
                    onChange={(e) => {
                        setStatusFilter(e.target.value);
                        setCurrentPage(1);
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500"
                >
                    <option value="active">Active Doctors</option>
                    <option value="archived">Archived Doctors</option>
                    <option value="all">All Doctors</option>
                </select>

                <button
                    onClick={fetchDoctors}
                    className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50"
                >
                    <FiRefreshCw size={16} />
                    Refresh
                </button>
            </div>

            {/* Doctors Table */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                            <tr>
                                <th className="px-5 py-4">Doctor</th>
                                <th className="px-5 py-4">Department</th>
                                <th className="px-5 py-4">Speciality</th>
                                <th className="px-5 py-4">Phone</th>
                                <th className="px-5 py-4">Availability</th>
                                <th className="px-5 py-4">Status</th>
                                <th className="px-5 py-4">Actions</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan="7" className="px-5 py-10 text-center text-slate-500">
                                        Loading doctors...
                                    </td>
                                </tr>
                            ) : doctors.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="px-5 py-10 text-center text-slate-500">
                                        No doctors found.
                                    </td>
                                </tr>
                            ) : (
                                doctors.map((doctor) => (
                                    <tr key={doctor._id} className="hover:bg-slate-50">
                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                                                    <FiUserCheck size={18} />
                                                </div>

                                                <span className="font-medium text-slate-800">
                                                    Dr. {doctor.name}
                                                </span>
                                            </div>
                                        </td>

                                        <td className="px-5 py-4 text-slate-600">
                                            {doctor.department}
                                        </td>

                                        <td className="px-5 py-4 text-slate-600">
                                            {doctor.speciality}
                                        </td>

                                        <td className="px-5 py-4 text-slate-600">
                                            {doctor.phone}
                                        </td>

                                        <td className="px-5 py-4">
                                            {doctor.isActive ? (
                                                <span className={`rounded-full px-3 py-1 text-xs font-medium ${getAvailabilityStyle(doctor.available)}`}>
                                                    {doctor.available ? "Available" : "Unavailable"}
                                                </span>
                                            ) : (
                                                <span className="text-xs text-slate-400">-</span>
                                            )}
                                        </td>

                                        <td className="px-5 py-4">
                                            <span className={`rounded-full px-3 py-1 text-xs font-medium ${doctor.isActive
                                                ? "bg-green-100 text-green-700"
                                                : "bg-red-100 text-red-700"
                                                }`}>
                                                {doctor.isActive ? "Active" : "Archived"}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-2">
                                                {doctor.isActive && (
                                                    <button
                                                        onClick={() => handleEdit(doctor)}
                                                        title="Edit Doctor"
                                                        className="rounded-md p-2 text-blue-600 hover:bg-blue-50"
                                                    >
                                                        <FiEdit2 size={16} />
                                                    </button>
                                                )}

                                                <button
                                                    onClick={() => handleDoctorAction(doctor)}
                                                    disabled={actionLoading === doctor._id}
                                                    title={doctor.isActive ? "Archive Doctor" : "Restore Doctor"}
                                                    className={`rounded-md p-2 disabled:opacity-50 ${doctor.isActive
                                                        ? "text-red-500 hover:bg-red-50"
                                                        : "text-green-600 hover:bg-green-50"
                                                        }`}
                                                >
                                                    {doctor.isActive
                                                        ? <FiArchive size={16} />
                                                        : <FiRotateCcw size={16} />
                                                    }
                                                </button>
                                            </div>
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
                        Showing {pagination.totalRecords === 0 ? 0 : (currentPage - 1) * 10 + 1}
                        {" - "}
                        {Math.min(currentPage * 10, pagination.totalRecords)}
                        {" of "}
                        {pagination.totalRecords} doctors
                    </p>

                    <div className="flex items-center gap-2">
                        <button
                            disabled={currentPage <= 1 || loading}
                            onClick={() => setCurrentPage((prev) => prev - 1)}
                            className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <FiChevronLeft />
                            Previous
                        </button>

                        <span className="text-sm text-slate-600">
                            Page {currentPage} of {pagination.totalPages || 1}
                        </span>

                        <button
                            disabled={currentPage >= pagination.totalPages || loading}
                            onClick={() => setCurrentPage((prev) => prev + 1)}
                            className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Next
                            <FiChevronRight />
                        </button>
                    </div>
                </div>
            </div>

            {/* Add / Edit Doctor Modal */}
            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">

                        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                            <div>
                                <h2 className="text-lg font-semibold text-slate-800">
                                    {selectedDoctor ? "Edit Doctor" : "Add Doctor"}
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Enter doctor information below.
                                </p>
                            </div>

                            <button
                                onClick={handleCloseForm}
                                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                            >
                                <FiX size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4 p-6">

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                    Doctor Name *
                                </label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    required
                                    placeholder="Enter doctor name"
                                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                    Department *
                                </label>
                                <input
                                    type="text"
                                    name="department"
                                    value={formData.department}
                                    onChange={handleInputChange}
                                    required
                                    placeholder="e.g. Cardiology"
                                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                    Speciality *
                                </label>
                                <input
                                    type="text"
                                    name="speciality"
                                    value={formData.speciality}
                                    onChange={handleInputChange}
                                    required
                                    placeholder="e.g. Cardiologist"
                                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                    Phone Number *
                                </label>
                                <input
                                    type="tel"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleInputChange}
                                    required
                                    placeholder="Enter phone number"
                                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                                />
                            </div>

                            {selectedDoctor && (
                                <label className="flex items-center gap-2 text-sm text-slate-700">
                                    <input
                                        type="checkbox"
                                        name="available"
                                        checked={formData.available}
                                        onChange={handleInputChange}
                                        className="h-4 w-4 accent-blue-600"
                                    />
                                    Doctor is available for appointments
                                </label>
                            )}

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
                                    disabled={submitting}
                                    className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                                >
                                    {submitting
                                        ? "Saving..."
                                        : selectedDoctor
                                            ? "Update Doctor"
                                            : "Add Doctor"
                                    }
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Doctors;
