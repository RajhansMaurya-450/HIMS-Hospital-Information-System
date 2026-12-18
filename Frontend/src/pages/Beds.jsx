
import { useCallback, useEffect, useState } from "react";
import { FiPlus, FiSearch, FiEdit2, FiX } from "react-icons/fi";
import toast from "react-hot-toast";
import { getBeds, createBed, updateBed } from "../services/bedService";
import { useAuth } from "../context/AuthContext";

const initialForm = {
    bedNumber: "",
    ward: "",
    bedType: "General",
    status: "Available",
};

const BED_TYPE_PREFIX = {
    General: "G",
    "Semi-Private": "S",
    Private: "P",
    ICU: "I",
};

const stripBedPrefix = (value) =>
    String(value || "").trim().replace(/^[GSPI]-/i, "");

const formatBedNumber = (rawNumber, bedType) => {
    const cleanNumber = stripBedPrefix(rawNumber);
    if (!cleanNumber) return "";
    const prefix = BED_TYPE_PREFIX[bedType];
    return prefix ? `${prefix}-${cleanNumber}` : cleanNumber;
};

const statusStyles = {
    Available: "bg-green-100 text-green-700",
    Occupied: "bg-red-100 text-red-700",
    Cleaning: "bg-yellow-100 text-yellow-700",
    Maintenance: "bg-gray-200 text-gray-700",
};

const Beds = () => {
    const { user } = useAuth();
    const isAdmin = user?.role?.toLowerCase() === "admin";

    const [beds, setBeds] = useState([]);
    const [pagination, setPagination] = useState({});
    const [loading, setLoading] = useState(true);

    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");
    const [bedType, setBedType] = useState("");
    const [currentPage, setCurrentPage] = useState(1);

    const [showModal, setShowModal] = useState(false);
    const [editingBed, setEditingBed] = useState(null);
    const [form, setForm] = useState(initialForm);
    const [saving, setSaving] = useState(false);

    const fetchBeds = useCallback(async () => {
        try {
            setLoading(true);

            const response = await getBeds({
                page: currentPage,
                search,
                status,
                bedType,
            });

            setBeds(response.data || []);
            setPagination(response.pagination || {});
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to fetch beds");
        } finally {
            setLoading(false);
        }
    }, [currentPage, search, status, bedType]);

    useEffect(() => {
        fetchBeds();
    }, [fetchBeds]);

    const handleFilterChange = (setter, value) => {
        setter(value);
        setCurrentPage(1);
    };

    const openAddModal = () => {
        setEditingBed(null);
        setForm(initialForm);
        setShowModal(true);
    };

    const openEditModal = (bed) => {
        setEditingBed(bed);
        setForm({
            bedNumber: stripBedPrefix(bed.bedNumber),
            ward: bed.ward,
            bedType: bed.bedType,
            status: bed.status,
        });
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const formattedBedNumber = formatBedNumber(form.bedNumber, form.bedType);

        if (!formattedBedNumber || !form.ward.trim()) {
            toast.error("Bed number and ward are required");
            return;
        }

        const payload = {
            ...form,
            bedNumber: formattedBedNumber,
            ward: form.ward.trim(),
        };

        try {
            setSaving(true);

            if (editingBed) {
                await updateBed(editingBed._id, payload);
                toast.success("Bed updated successfully");
            } else {
                await createBed(payload);
                toast.success("Bed created successfully");
            }

            setShowModal(false);
            setForm(initialForm);
            setEditingBed(null);

            if (!editingBed) {
                if (currentPage !== 1) {
                    setCurrentPage(1);
                } else {
                    fetchBeds();
                }
            } else {
                fetchBeds();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Operation failed");
        } finally {
            setSaving(false);
        }
    };

    const handlePageChange = (page) => {
        setCurrentPage(page);
    };

    const totalBeds = pagination.totalRecords || 0;

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Bed Management</h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Manage hospital beds, wards and availability.
                    </p>
                </div>

                {isAdmin && (
                    <button
                        onClick={openAddModal}
                        className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium"
                    >
                        <FiPlus /> Add Bed
                    </button>
                )}
            </div>

            {/* Summary */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {["Available", "Occupied", "Cleaning", "Maintenance"].map((item) => {
                    const count = beds.filter((bed) => bed.status === item).length;

                    return (
                        <div key={item} className="bg-white border border-slate-200 rounded-xl p-4">
                            <p className="text-sm text-slate-500">{item}</p>
                            <h2 className="text-2xl font-bold text-slate-800 mt-2">{count}</h2>
                            <p className="text-xs text-slate-400 mt-1">Current page</p>
                        </div>
                    );
                })}
            </div>

            {/* Filters */}
            <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="relative">
                        <FiSearch className="absolute left-3 top-3 text-slate-400" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => handleFilterChange(setSearch, e.target.value)}
                            placeholder="Search bed number or ward..."
                            className="w-full border border-slate-300 rounded-lg pl-10 pr-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

                    <select
                        value={status}
                        onChange={(e) => handleFilterChange(setStatus, e.target.value)}
                        className="border border-slate-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="">All Statuses</option>
                        <option value="Available">Available</option>
                        <option value="Occupied">Occupied</option>
                        <option value="Cleaning">Cleaning</option>
                        <option value="Maintenance">Maintenance</option>
                    </select>

                    <select
                        value={bedType}
                        onChange={(e) => handleFilterChange(setBedType, e.target.value)}
                        className="border border-slate-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="">All Bed Types</option>
                        <option value="General">General</option>
                        <option value="Semi-Private">Semi-Private</option>
                        <option value="Private">Private</option>
                        <option value="ICU">ICU</option>
                    </select>
                </div>
            </div>

            {/* Bed Table */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-4 border-b border-slate-200">
                    <h2 className="font-semibold text-slate-800">Hospital Beds</h2>
                    <p className="text-xs text-slate-500 mt-1">
                        {totalBeds} total beds
                    </p>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-slate-600">
                            <tr>
                                <th className="px-5 py-3 font-medium">Bed Number</th>
                                <th className="px-5 py-3 font-medium">Ward</th>
                                <th className="px-5 py-3 font-medium">Bed Type</th>
                                <th className="px-5 py-3 font-medium">Status</th>
                                {isAdmin && <th className="px-5 py-3 font-medium">Action</th>}
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={isAdmin ? 5 : 4} className="text-center py-10 text-slate-500">
                                        Loading beds...
                                    </td>
                                </tr>
                            ) : beds.length === 0 ? (
                                <tr>
                                    <td colSpan={isAdmin ? 5 : 4} className="text-center py-10 text-slate-500">
                                        No beds found.
                                    </td>
                                </tr>
                            ) : (
                                beds.map((bed) => (
                                    <tr key={bed._id} className="hover:bg-slate-50">
                                        <td className="px-5 py-4 font-medium text-slate-800">
                                            {bed.bedNumber}
                                        </td>
                                        <td className="px-5 py-4 text-slate-600">{bed.ward}</td>
                                        <td className="px-5 py-4 text-slate-600">{bed.bedType}</td>
                                        <td className="px-5 py-4">
                                            <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusStyles[bed.status] || ""}`}>
                                                {bed.status}
                                            </span>
                                        </td>

                                        {isAdmin && (
                                            <td className="px-5 py-4">
                                                <button
                                                    onClick={() => openEditModal(bed)}
                                                    className="p-2 rounded-lg text-blue-600 hover:bg-blue-50"
                                                    title="Edit bed"
                                                >
                                                    <FiEdit2 />
                                                </button>
                                            </td>
                                        )}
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
                            onClick={() => handlePageChange(currentPage - 1)}
                            className="px-3 py-2 border rounded-lg text-sm disabled:opacity-40"
                        >
                            Previous
                        </button>
                        <button
                            disabled={!pagination.hasNextPage || loading}
                            onClick={() => handlePageChange(currentPage + 1)}
                            className="px-3 py-2 border rounded-lg text-sm disabled:opacity-40"
                        >
                            Next
                        </button>
                    </div>
                </div>
            </div>

            {/* Add/Edit Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-lg">
                        <div className="flex items-center justify-between p-5 border-b">
                            <h2 className="text-lg font-semibold text-slate-800">
                                {editingBed ? "Edit Bed" : "Add New Bed"}
                            </h2>
                            <button
                                onClick={() => setShowModal(false)}
                                className="text-slate-500 hover:text-slate-800"
                            >
                                <FiX size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-5 space-y-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">Bed Type</label>
                                <select
                                    value={form.bedType}
                                    onChange={(e) => setForm({ ...form, bedType: e.target.value })}
                                    className="w-full border rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="General">General</option>
                                    <option value="Semi-Private">Semi-Private</option>
                                    <option value="Private">Private</option>
                                    <option value="ICU">ICU</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1">Bed Number</label>
                                <div className="flex items-center rounded-lg border overflow-hidden focus-within:ring-2 focus-within:ring-blue-500">
                                    <span className="bg-slate-100 border-r px-3 py-2.5 text-sm font-semibold text-slate-700 select-none">
                                        {BED_TYPE_PREFIX[form.bedType] || "B"}-
                                    </span>
                                    <input
                                        value={form.bedNumber}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                bedNumber: e.target.value.replace(/^[GSPI]-/i, ""),
                                            })
                                        }
                                        placeholder="e.g. 110"
                                        className="w-full px-3 py-2.5 text-sm outline-none"
                                        required
                                    />
                                </div>
                                {form.bedNumber.trim() && (
                                    <p className="mt-1 text-xs text-slate-500">
                                        Saved as:{" "}
                                        <span className="font-semibold text-slate-700">
                                            {formatBedNumber(form.bedNumber, form.bedType)}
                                        </span>
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1">Ward</label>
                                <input
                                    value={form.ward}
                                    onChange={(e) => setForm({ ...form, ward: e.target.value })}
                                    placeholder="e.g. General Ward"
                                    className="w-full border rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                                    required
                                />
                            </div>

                            {editingBed && (
                                <div>
                                    <label className="block text-sm font-medium mb-1">Status</label>
                                    <select
                                        value={form.status}
                                        onChange={(e) => setForm({ ...form, status: e.target.value })}
                                        className="w-full border rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="Available">Available</option>
                                        <option value="Occupied">Occupied</option>
                                        <option value="Cleaning">Cleaning</option>
                                        <option value="Maintenance">Maintenance</option>
                                    </select>
                                    <p className="text-xs text-slate-500 mt-1">
                                        Occupied beds can only be released through discharge.
                                    </p>
                                </div>
                            )}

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
                                    disabled={saving}
                                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm disabled:opacity-50"
                                >
                                    {saving ? "Saving..." : editingBed ? "Update Bed" : "Create Bed"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Beds;
