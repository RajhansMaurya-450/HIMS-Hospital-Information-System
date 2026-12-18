
const Doctor = require("../models/Doctor");
const Appointment = require("../models/Appointment");
const { sendServerError } = require("../utils/errorResponse");
const { escapeRegex } = require("../utils/regexHelper");

// Create Doctor
const createDoctor = async (req, res) => {
    try {
        const { name, department, speciality, phone } = req.body;

        if (!name || !department || !speciality || !phone) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        const doctor = await Doctor.create({
            name,
            department,
            speciality,
            phone
        });

        res.status(201).json({
            success: true,
            message: "Doctor created successfully",
            data: doctor
        });
    } catch (error) {
        return sendServerError(res, error, "DoctorController");
    }
};


// Get Doctors
const getDoctors = async (req, res) => {
    try {
        const {
            search,
            department,
            status = "active",
            availableOnly
        } = req.query;

        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = 10;
        const skip = (page - 1) * limit;

        const filter = {};

        // Active / Archived filter
        if (status === "active") {
            filter.isActive = true;
        } else if (status === "archived") {
            filter.isActive = false;
        } else if (status !== "all") {
            return res.status(400).json({
                success: false,
                message: "Invalid doctor status filter"
            });
        }

        // Department filter (case-insensitive exact match)
        const safeDepartment = escapeRegex(department);
        if (safeDepartment) {
            filter.department = {
                $regex: `^${safeDepartment}$`,
                $options: "i"
            };
        }

        // Available doctors only (optional)
        if (availableOnly === "true") {
            filter.available = true;
        }

        // Search filter
        const safeSearch = escapeRegex(search);
        if (safeSearch) {
            const searchRegex = {
                $regex: safeSearch,
                $options: "i"
            };

            filter.$or = [
                { name: searchRegex },
                { department: searchRegex },
                { speciality: searchRegex },
                { phone: searchRegex }
            ];
        }

        const [doctors, totalRecords] = await Promise.all([
            Doctor.find(filter)
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit),

            Doctor.countDocuments(filter)
        ]);

        const totalPages = Math.ceil(totalRecords / limit);

        res.status(200).json({
            success: true,
            count: totalRecords,
            data: doctors,
            pagination: {
                totalRecords,
                currentPage: page,
                totalPages,
                limit,
                hasNextPage: page < totalPages,
                hasPrevPage: page > 1
            }
        });

    } catch (error) {
        return sendServerError(res, error, "DoctorController");
    }
};




// Update Doctor
const updateDoctor = async (req, res) => {
    try {
        const allowedFields = [
            "name",
            "department",
            "speciality",
            "phone",
            "available"
        ];

        const updates = {};

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        const doctor = await Doctor.findOneAndUpdate(
            { _id: req.params.id, isActive: true },
            updates,
            { new: true, runValidators: true }
        );

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: "Active doctor not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Doctor updated successfully",
            data: doctor
        });
    } catch (error) {
        return sendServerError(res, error, "DoctorController");
    }
};

// Archive Doctor
const archiveDoctor = async (req, res) => {
    try {
        const doctor = await Doctor.findOne({
            _id: req.params.id,
            isActive: true
        });

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: "Active doctor not found"
            });
        }

        // Prevent archiving doctor with upcoming appointments
        const upcomingAppointment = await Appointment.findOne({
            doctor: doctor._id,
            status: { $in: ["Booked", "Confirmed", "Checked-in"] },
            date: { $gte: new Date() }
        });

        if (upcomingAppointment) {
            return res.status(400).json({
                success: false,
                message: "Cannot archive doctor with pending appointments"
            });
        }

        doctor.isActive = false;
        doctor.available = false;
        await doctor.save();

        res.status(200).json({
            success: true,
            message: "Doctor archived successfully"
        });
    } catch (error) {
        return sendServerError(res, error, "DoctorController");
    }
};

// Restore Doctor
const restoreDoctor = async (req, res) => {
    try {
        const doctor = await Doctor.findOneAndUpdate(
            { _id: req.params.id, isActive: false },
            { isActive: true, available: true },
            { new: true }
        );

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: "Archived doctor not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Doctor restored successfully",
            data: doctor
        });
    } catch (error) {
        return sendServerError(res, error, "DoctorController");
    }
};


const getDepartments = async (req, res) => {
    try {
        const departments = await Doctor.distinct("department", {
            isActive: true
        });

        const data = departments
            .filter(Boolean)
            .map((department) => department.trim())
            .filter((department, index, arr) =>
                arr.findIndex(
                    (item) => item.toLowerCase() === department.toLowerCase()
                ) === index
            )
            .sort();

        res.status(200).json({
            success: true,
            data
        });
    } catch (error) {
        return sendServerError(res, error, "DoctorController");
    }
};


module.exports = {
    createDoctor,
    getDoctors,
    updateDoctor,
    archiveDoctor,
    restoreDoctor,
    getDepartments
};
