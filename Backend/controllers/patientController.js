
const Patient = require("../models/Patient");
const { sendServerError } = require("../utils/errorResponse");
const { escapeRegex } = require("../utils/regexHelper");

// Create Patient
const createPatient = async (req, res) => {
    try {
        const {
            name,
            age,
            gender,
            phone,
            address,
            emergencyContact
        } = req.body;

        if (
            !name ||
            age === undefined ||
            !gender ||
            !phone ||
            !address ||
            !emergencyContact
        ) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        const patient = await Patient.create({
            name,
            age,
            gender,
            phone,
            address,
            emergencyContact
        });

        res.status(201).json({
            success: true,
            message: "Patient registered successfully",
            patient
        });

    } catch (error) {
        return sendServerError(res, error, "PatientController");
    }
};



// Get All Patients
const getPatients = async (req, res) => {
    try {
        const { search } = req.query;

        const page = Math.max(1, parseInt(req.query.page, 10) || 1);

        // Default 10 records, but allow 5 for searchable dropdown
        const requestedLimit = parseInt(req.query.limit, 10) || 10;
        const limit = Math.min(Math.max(requestedLimit, 1), 10);

        const skip = (page - 1) * limit;

        let filter = {};

        const safeSearch = escapeRegex(search);
        if (safeSearch) {
            filter = {
                $or: [
                    { name: { $regex: safeSearch, $options: "i" } },
                    { uhid: { $regex: safeSearch, $options: "i" } },
                    { phone: { $regex: safeSearch, $options: "i" } }
                ]
            };
        }

        const [patients, totalRecords] = await Promise.all([
            Patient.find(filter)
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit),

            Patient.countDocuments(filter)
        ]);

        const totalPages = Math.ceil(totalRecords / limit);

        res.status(200).json({
            success: true,
            count: totalRecords,
            patients,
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
        return sendServerError(res, error, "PatientController");
    }
};



// Get Single Patient
const getPatientById = async (req, res) => {
    try {
        const patient = await Patient.findById(req.params.id);

        if (!patient) {
            return res.status(404).json({
                success: false,
                message: "Patient not found"
            });
        }

        res.status(200).json({
            success: true,
            patient
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Invalid patient ID or server error"
        });
    }
};


// Update Patient
const updatePatient = async (req, res) => {
    try {
        const allowedFields = [
            "name",
            "age",
            "gender",
            "phone",
            "address",
            "emergencyContact"
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        const patient = await Patient.findByIdAndUpdate(
            req.params.id,
            updates,
            {
                new: true,
                runValidators: true
            }
        );

        if (!patient) {
            return res.status(404).json({
                success: false,
                message: "Patient not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Patient updated successfully",
            patient
        });

    } catch (error) {
        return sendServerError(res, error, "PatientController");
    }
};

const archivePatient = async (req, res) => {
    try {
        const patient = await Patient.findById(req.params.id);

        if (!patient) {
            return res.status(404).json({
                success: false,
                message: "Patient not found",
            });
        }

        if (!patient.isActive) {
            return res.status(400).json({
                success: false,
                message: "Patient is already archived",
            });
        }

        patient.isActive = false;
        await patient.save();

        res.status(200).json({
            success: true,
            message: "Patient archived successfully",
            data: patient,
        });
    } catch (error) {
        return sendServerError(res, error, "PatientController");
    }
};

const restorePatient = async (req, res) => {
    try {
        const patient = await Patient.findById(req.params.id);

        if (!patient) {
            return res.status(404).json({
                success: false,
                message: "Patient not found",
            });
        }

        if (patient.isActive) {
            return res.status(400).json({
                success: false,
                message: "Patient is already active",
            });
        }

        patient.isActive = true;
        await patient.save();

        res.status(200).json({
            success: true,
            message: "Patient restored successfully",
            data: patient,
        });
    } catch (error) {
        return sendServerError(res, error, "PatientController");
    }
};


module.exports = {
    createPatient,
    getPatients,
    getPatientById,
    updatePatient,
    archivePatient,
    restorePatient
};
