
import { useState, useEffect } from "react";
import { FiX, FiAlertCircle } from "react-icons/fi";
import {
    createPatient,
    updatePatient
} from "../services/patientService";
import toast from "react-hot-toast";

const PatientForm = ({ onClose, onSuccess, patient = null }) => {
    const isEditMode = Boolean(patient);

    const [formData, setFormData] = useState({
        name: "",
        age: "",
        gender: "",
        phone: "",
        address: "",
        emergencyContact: "",
    });

    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (patient) {
            setFormData({
                name: patient.name || "",
                age: patient.age ?? "",
                gender: patient.gender || "",
                phone: patient.phone || "",
                address: patient.address || "",
                emergencyContact: patient.emergencyContact || "",
            });
        }
    }, [patient]);

    const validateField = (name, value) => {
        switch (name) {
            case "name":
                if (!value.trim()) return "Patient name is required.";
                if (value.trim().length < 2)
                    return "Name must be at least 2 characters.";
                return "";

            case "age":
                if (value === "") return "Age is required.";
                if (!Number.isInteger(Number(value)) || Number(value) < 0 || Number(value) > 120)
                    return "Enter a valid age between 0 and 120.";
                return "";

            case "gender":
                if (!value) return "Please select gender.";
                return "";

            case "phone":
                if (!value.trim()) return "Phone number is required.";
                if (!/^[6-9]\d{9}$/.test(value.trim()))
                    return "Enter a valid 10-digit mobile number.";
                return "";

            case "emergencyContact":
                if (value && !/^[6-9]\d{9}$/.test(value.trim()))
                    return "Enter a valid 10-digit mobile number.";
                return "";

            default:
                return "";
        }
    };

    const validateForm = () => {
        const newErrors = {};

        Object.keys(formData).forEach((field) => {
            const error = validateField(field, formData[field]);
            if (error) newErrors[field] = error;
        });

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));

        if (errors[name]) {
            setErrors((prev) => ({
                ...prev,
                [name]: validateField(name, value),
            }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            toast.error("Please correct the highlighted fields.");
            return;
        }

        try {
            setLoading(true);

            const patientData = {
                ...formData,
                name: formData.name.trim(),
                age: Number(formData.age),
                phone: formData.phone.trim(),
                address: formData.address.trim(),
                emergencyContact: formData.emergencyContact.trim(),
            };

            if (isEditMode) {
                await updatePatient(patient._id, patientData);
                toast.success("Patient details updated successfully!");
            } else {
                await createPatient(patientData);
                toast.success("Patient registered successfully!");
            }

            await onSuccess();
            onClose();

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                `Failed to ${isEditMode ? "update" : "register"} patient.`
            );
        } finally {
            setLoading(false);
        }
    };

    const inputClass = (field) =>
        `w-full rounded-xl border bg-slate-50 px-4 py-3 text-sm outline-none transition focus:bg-white ${errors[field]
            ? "border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-100"
            : "border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-50"
        }`;

    const ErrorMessage = ({ field }) =>
        errors[field] ? (
            <p className="mt-1.5 flex items-center gap-1 text-xs text-red-600">
                <FiAlertCircle size={13} />
                {errors[field]}
            </p>
        ) : null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
            <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-xl">

                <div className="flex items-center justify-between border-b border-slate-100 p-6">
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">
                            {isEditMode ? "Edit Patient Details" : "Register New Patient"}
                        </h2>
                        <p className="mt-1 text-sm text-slate-400">
                            {isEditMode
                                ? "Update patient information below."
                                : "Enter patient information below."}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                    >
                        <FiX size={22} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} noValidate className="space-y-5 p-6">

                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                            Patient Name *
                        </label>
                        <input
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            className={inputClass("name")}
                            placeholder="Enter full name"
                        />
                        <ErrorMessage field="name" />
                    </div>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                Age *
                            </label>
                            <input
                                type="number"
                                name="age"
                                value={formData.age}
                                onChange={handleChange}
                                className={inputClass("age")}
                                placeholder="Enter age"
                            />
                            <ErrorMessage field="age" />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                Gender *
                            </label>
                            <select
                                name="gender"
                                value={formData.gender}
                                onChange={handleChange}
                                className={inputClass("gender")}
                            >
                                <option value="">Select gender</option>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Other">Other</option>
                            </select>
                            <ErrorMessage field="gender" />
                        </div>
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                            Phone Number *
                        </label>
                        <input
                            type="tel"
                            name="phone"
                            value={formData.phone}
                            onChange={handleChange}
                            className={inputClass("phone")}
                            placeholder="Enter 10-digit mobile number"
                        />
                        <ErrorMessage field="phone" />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                            Address
                        </label>
                        <textarea
                            name="address"
                            value={formData.address}
                            onChange={handleChange}
                            className={inputClass("address")}
                            rows="2"
                            placeholder="Enter address"
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                            Emergency Contact
                        </label>
                        <input
                            type="tel"
                            name="emergencyContact"
                            value={formData.emergencyContact}
                            onChange={handleChange}
                            className={inputClass("emergencyContact")}
                            placeholder="Enter 10-digit mobile number"
                        />
                        <ErrorMessage field="emergencyContact" />
                    </div>

                    <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={loading}
                            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                        >
                            {loading
                                ? "Please wait..."
                                : isEditMode
                                    ? "Update Patient"
                                    : "Register Patient"}
                        </button>
                    </div>

                </form>
            </div>
        </div>
    );
};

export default PatientForm;
