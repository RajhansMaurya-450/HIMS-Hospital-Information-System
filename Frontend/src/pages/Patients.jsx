
import { useEffect, useState } from "react";
import { FiSearch, FiPlus, FiRefreshCw, FiEdit2 } from "react-icons/fi";
import toast from "react-hot-toast";
import {
    getPatients,
    archivePatient,
    restorePatient
} from "../services/patientService";
import PatientForm from "../components/PatientForm";

const Patients = () => {
    const [patients, setPatients] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [actionLoading, setActionLoading] = useState("");

    const fetchPatients = async (searchValue = search) => {
        try {
            setLoading(true);
            setError("");

            const response = await getPatients({
                search: searchValue.trim(),
            });

            setPatients(response.patients || []);
        } catch (error) {
            console.error("Patients API Error:", error);
            setError(
                error.response?.data?.message || "Failed to load patients."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPatients();
    }, []);

    const handleSearch = (e) => {
        e.preventDefault();
        fetchPatients(search);
    };

    const handleEdit = (patient) => {
        setSelectedPatient(patient);
        setShowForm(true);
    };

    const handleAddPatient = () => {
        setSelectedPatient(null);
        setShowForm(true);
    };

    const handleCloseForm = () => {
        setShowForm(false);
        setSelectedPatient(null);
    };

    const handlePatientStatus = async (patient) => {
        const action = patient.isActive ? "archive" : "restore";

        const confirmed = window.confirm(
            `Are you sure you want to ${action} ${patient.name}?`
        );

        if (!confirmed) return;

        try {
            setActionLoading(patient._id);

            if (action === "archive") {
                await archivePatient(patient._id);
                toast.success("Patient archived successfully");
            } else {
                await restorePatient(patient._id);
                toast.success("Patient restored successfully");
            }

            await fetchPatients();
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                `Failed to ${action} patient`
            );
        } finally {
            setActionLoading("");
        }
    };

    return (
        <div className="space-y-6">

            {/* Page Heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">
                        Patients
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Manage and view registered patients.
                    </p>
                </div>

                <button
                    onClick={handleAddPatient}
                    className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                    <FiPlus size={18} />
                    Add Patient
                </button>

                {showForm && (
                    <PatientForm
                        patient={selectedPatient}
                        onClose={handleCloseForm}
                        onSuccess={fetchPatients}
                    />
                )}
            </div>

            {/* Search */}
            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                <form onSubmit={handleSearch} className="flex gap-3">
                    <div className="relative flex-1">
                        <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />

                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by patient name or UHID..."
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none focus:border-blue-500 focus:bg-white"
                        />
                    </div>

                    <button
                        type="submit"
                        className="rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                        Search
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setSearch("");
                            fetchPatients("");
                        }}
                        className="rounded-xl border border-slate-200 px-4 text-slate-500 hover:bg-slate-50"
                        title="Refresh"
                    >
                        <FiRefreshCw size={18} />
                    </button>
                </form>
            </div>

            {/* Patient Table */}
            <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-6 py-5">
                    <h2 className="font-bold text-slate-800">
                        Patient Records
                    </h2>
                    <p className="mt-1 text-xs text-slate-400">
                        {patients.length} records found
                    </p>
                </div>

                {loading ? (
                    <div className="p-12 text-center text-sm text-slate-400">
                        Loading patients...
                    </div>
                ) : error ? (
                    <div className="p-12 text-center text-sm text-red-500">
                        {error}
                    </div>
                ) : patients.length === 0 ? (
                    <div className="p-12 text-center text-sm text-slate-400">
                        No patients found.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="px-6 py-4">UHID</th>
                                    <th className="px-6 py-4">Patient Name</th>
                                    <th className="px-6 py-4">Age</th>
                                    <th className="px-6 py-4">Gender</th>
                                    <th className="px-6 py-4">Phone</th>
                                    <th className="px-6 py-4">Status</th>
                                    <th className="px-6 py-4">Actions</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {patients.map((patient) => (
                                    <tr
                                        key={patient._id}
                                        className="hover:bg-slate-50"
                                    >
                                        <td className="whitespace-nowrap px-6 py-4 font-medium text-blue-600">
                                            {patient.uhid}
                                        </td>

                                        <td className="whitespace-nowrap px-6 py-4 font-semibold text-slate-700">
                                            {patient.name}
                                        </td>

                                        <td className="px-6 py-4 text-slate-600">
                                            {patient.age}
                                        </td>

                                        <td className="px-6 py-4 text-slate-600">
                                            {patient.gender}
                                        </td>

                                        <td className="px-6 py-4 text-slate-600">
                                            {patient.phone}
                                        </td>

                                        <td className="px-6 py-4">
                                            <span
                                                className={`rounded-full px-3 py-1 text-xs font-medium ${patient.isActive
                                                    ? "bg-green-50 text-green-600"
                                                    : "bg-slate-100 text-slate-500"
                                                    }`}
                                            >
                                                {patient.isActive ? "Active" : "Archived"}
                                            </span>
                                        </td>

                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => handleEdit(patient)}
                                                    className="flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-100"
                                                >
                                                    <FiEdit2 size={14} />
                                                    Edit
                                                </button>

                                                <button
                                                    onClick={() => handlePatientStatus(patient)}
                                                    disabled={actionLoading === patient._id}
                                                    className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${patient.isActive
                                                        ? "bg-red-50 text-red-600 hover:bg-red-100"
                                                        : "bg-green-50 text-green-600 hover:bg-green-100"
                                                        }`}
                                                >
                                                    {actionLoading === patient._id
                                                        ? "Please wait..."
                                                        : patient.isActive
                                                            ? "Archive"
                                                            : "Restore"}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Patients;
