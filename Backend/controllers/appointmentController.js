
const Appointment = require("../models/Appointment");
const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const { sendServerError } = require("../utils/errorResponse");
const { escapeRegex } = require("../utils/regexHelper");

// Book Appointment

const bookAppointment = async (req, res) => {
    try {
        const {
            patient,
            doctor,
            department,
            date,
            time,
            reason
        } = req.body;

        if (!patient || !doctor || !department || !date || !time || !reason) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        // Validate date format
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return res.status(400).json({
                success: false,
                message: "Date must be in YYYY-MM-DD format"
            });
        }

        // Validate time format
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
            return res.status(400).json({
                success: false,
                message: "Time must be in HH:mm format"
            });
        }

        // Check patient
        const existingPatient = await Patient.findOne({
            _id: patient,
            isActive: true
        });

        if (!existingPatient) {
            return res.status(404).json({
                success: false,
                message: "Active patient not found"
            });
        }

        // Check doctor
        const existingDoctor = await Doctor.findOne({
            _id: doctor,
            isActive: true,
            available: true
        });

        if (!existingDoctor) {
            return res.status(404).json({
                success: false,
                message: "Doctor not found or unavailable"
            });
        }

        // Validate doctor belongs to selected department
        if (
            existingDoctor.department.trim().toLowerCase() !==
            department.trim().toLowerCase()
        ) {
            return res.status(400).json({
                success: false,
                message: "Selected doctor does not belong to this department"
            });
        }

        // Validate appointment date and time
        const appointmentDate = new Date(`${date}T${time}:00`);

        if (
            Number.isNaN(appointmentDate.getTime()) ||
            appointmentDate <= new Date()
        ) {
            return res.status(400).json({
                success: false,
                message: "Appointment date and time must be in the future"
            });
        }

        // Check duplicate doctor slot
        const duplicateAppointment = await Appointment.findOne({
            doctor,
            date: new Date(`${date}T00:00:00`),
            time,
            status: { $ne: "Cancelled" }
        });

        if (duplicateAppointment) {
            return res.status(409).json({
                success: false,
                message: "Doctor already has an appointment in this time slot"
            });
        }

        // Create appointment using doctor's actual department
        const appointment = await Appointment.create({
            patient,
            doctor,
            department: existingDoctor.department,
            date: new Date(`${date}T00:00:00`),
            time,
            reason
        });

        res.status(201).json({
            success: true,
            message: "Appointment booked successfully",
            data: appointment
        });

    } catch (error) {
        return sendServerError(res, error, "AppointmentController");
    }
};


// Get All Appointments + Search + Pagination
const getAppointments = async (req, res) => {
    try {
        const { status, search } = req.query;

        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = 10;
        const skip = (page - 1) * limit;

        const filter = {};

        // Status filter
        if (status) {
            filter.status = status;
        }

        // Search patients and doctors separately
        const safeSearch = escapeRegex(search);
        if (safeSearch) {
            const searchRegex = {
                $regex: safeSearch,
                $options: "i"
            };

            const [matchingPatients, matchingDoctors] = await Promise.all([
                Patient.find({
                    $or: [
                        { name: searchRegex },
                        { uhid: searchRegex },
                        { phone: searchRegex }
                    ]
                }).select("_id"),

                Doctor.find({
                    name: searchRegex
                }).select("_id")
            ]);

            const patientIds = matchingPatients.map(patient => patient._id);
            const doctorIds = matchingDoctors.map(doctor => doctor._id);

            filter.$or = [
                { patient: { $in: patientIds } },
                { doctor: { $in: doctorIds } },
                { department: searchRegex }
            ];
        }

        const [appointments, totalRecords] = await Promise.all([
            Appointment.find(filter)
                .populate("patient", "name uhid phone")
                .populate("doctor", "name department speciality")
                .sort({ date: -1, time: -1, _id: -1 })
                .skip(skip)
                .limit(limit),

            Appointment.countDocuments(filter)
        ]);

        const totalPages = Math.ceil(totalRecords / limit);

        res.status(200).json({
            success: true,
            count: totalRecords,
            appointments,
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
        return sendServerError(res, error, "AppointmentController");
    }
};


// Get Appointment By ID
const getAppointmentById = async (req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id)
            .populate("patient", "name uhid phone age gender")
            .populate("doctor", "name department speciality phone");

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: "Appointment not found"
            });
        }

        res.status(200).json({
            success: true,
            data: appointment
        });
    } catch (error) {
        return sendServerError(res, error, "AppointmentController");
    }
};

// Update Appointment Status
const updateAppointmentStatus = async (req, res) => {
    try {
        const { status } = req.body;

        const allowedStatuses = [
            "Booked",
            "Confirmed",
            "Checked-in",
            "Completed",
            "Cancelled"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment status"
            });
        }

        const appointment = await Appointment.findById(req.params.id);

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: "Appointment not found"
            });
        }

        if (["Completed", "Cancelled"].includes(appointment.status)) {
            return res.status(400).json({
                success: false,
                message: "Completed or cancelled appointment cannot be modified"
            });
        }

        appointment.status = status;
        await appointment.save();

        res.status(200).json({
            success: true,
            message: "Appointment status updated successfully",
            data: appointment
        });
    } catch (error) {
        return sendServerError(res, error, "AppointmentController");
    }
};

module.exports = {
    bookAppointment,
    getAppointments,
    getAppointmentById,
    updateAppointmentStatus
};
