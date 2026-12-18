
const mongoose = require("mongoose");
const Admission = require("../models/Admission.js");
const Patient = require("../models/Patient.js");
const Doctor = require("../models/Doctor.js");
const Bed = require("../models/Bed.js");
const { sendServerError } = require("../utils/errorResponse");

// Create Admission and Allocate Bed
const createAdmission = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const {
      patient,
      doctor,
      bed,
      department,
      reason,
      admissionDate
    } = req.body;

    if (!patient || !doctor || !bed || !department || !reason) {
      return res.status(400).json({
        success: false,
        message: "Patient, doctor, bed, department and reason are required"
      });
    }

    if (
      !mongoose.isValidObjectId(patient) ||
      !mongoose.isValidObjectId(doctor) ||
      !mongoose.isValidObjectId(bed)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid patient, doctor or bed ID"
      });
    }

    const date = admissionDate
      ? new Date(admissionDate)
      : new Date();

    if (Number.isNaN(date.getTime()) || date > new Date()) {
      return res.status(400).json({
        success: false,
        message: "Invalid admission date"
      });
    }

    let createdAdmission;

    await session.withTransaction(async () => {
      // Check active patient
      const existingPatient = await Patient.findOne({
        _id: patient,
        isActive: true
      }).session(session);

      if (!existingPatient) {
        throw new Error("Active patient not found");
      }

      // Check active doctor
      const existingDoctor = await Doctor.findOne({
        _id: doctor,
        isActive: true
      }).session(session);

      if (!existingDoctor) {
        throw new Error("Active doctor not found");
      }

      // Check existing active admission
      const activeAdmission = await Admission.findOne({
        patient,
        status: "Admitted"
      }).session(session);

      if (activeAdmission) {
        throw new Error("Patient already has an active admission");
      }

      // Atomically allocate only an Available bed
      const allocatedBed = await Bed.findOneAndUpdate(
        {
          _id: bed,
          status: "Available"
        },
        {
          $set: { status: "Occupied" }
        },
        {
          new: true,
          session
        }
      );

      if (!allocatedBed) {
        throw new Error("Bed is not available for allocation");
      }

      const admission = await Admission.create(
        [
          {
            patient,
            doctor,
            bed,
            department,
            reason,
            admissionDate: date,
            status: "Admitted"
          }
        ],
        { session }
      );

      createdAdmission = admission[0];
    });

    res.status(201).json({
      success: true,
      message: "Patient admitted and bed allocated successfully",
      data: createdAdmission
    });

  } catch (error) {
    const knownErrors = [
      "Active patient not found",
      "Active doctor not found",
      "Patient already has an active admission",
      "Bed is not available for allocation"
    ];

    return sendServerError(res, error, "AdmissionController.createAdmission", {
      isClientError: knownErrors.includes(error.message),
    });

  } finally {
    await session.endSession();
  }
};

// Get All Admissions
const getAdmissions = async (req, res) => {
  try {
    const { status, search } = req.query;

    const filter = {};

    if (status) {
      filter.status = status;
    }

    let admissions = await Admission.find(filter)
      .populate("patient", "name uhid phone age gender")
      .populate("doctor", "name department speciality")
      .populate("bed", "bedNumber ward bedType status")
      .sort({ admissionDate: -1 });

    if (search) {
      const term = search.toLowerCase();

      admissions = admissions.filter((item) =>
        item.patient?.name.toLowerCase().includes(term) ||
        item.patient?.uhid.toLowerCase().includes(term) ||
        item.bed?.bedNumber.toLowerCase().includes(term)
      );
    }

    res.status(200).json({
      success: true,
      count: admissions.length,
      data: admissions
    });

  } catch (error) {
    return sendServerError(res, error, "AdmissionController");
  }
};

// Get Admission By ID
const getAdmissionById = async (req, res) => {
  try {
    const admission = await Admission.findById(req.params.id)
      .populate("patient", "name uhid phone age gender")
      .populate("doctor", "name department speciality")
      .populate("bed", "bedNumber ward bedType status");

    if (!admission) {
      return res.status(404).json({
        success: false,
        message: "Admission not found"
      });
    }

    res.status(200).json({
      success: true,
      data: admission
    });

  } catch (error) {
    return sendServerError(res, error, "AdmissionController");
  }
};

module.exports = {
  createAdmission,
  getAdmissions,
  getAdmissionById
};
