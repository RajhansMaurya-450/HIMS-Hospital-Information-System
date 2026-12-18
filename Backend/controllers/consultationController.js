
const Consultation = require("../models/Consultation");
const Appointment = require("../models/Appointment");
const { sendServerError } = require("../utils/errorResponse");

// Create Consultation
const createConsultation = async (req, res) => {
  try {
    const {
      appointment,
      symptoms,
      diagnosis,
      notes,
      prescription
    } = req.body;

    if (!appointment || !symptoms || !diagnosis) {
      return res.status(400).json({
        success: false,
        message: "Appointment, symptoms and diagnosis are required"
      });
    }

    // Find appointment
    const existingAppointment = await Appointment.findById(appointment);

    if (!existingAppointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    // Only checked-in appointments can be consulted
    if (existingAppointment.status !== "Checked-in") {
      return res.status(400).json({
        success: false,
        message: "Only checked-in appointments can have a consultation"
      });
    }

    // Check duplicate consultation
    const existingConsultation = await Consultation.findOne({
      appointment
    });

    if (existingConsultation) {
      return res.status(409).json({
        success: false,
        message: "Consultation already exists for this appointment"
      });
    }

    const consultation = await Consultation.create({
      appointment,
      patient: existingAppointment.patient,
      doctor: existingAppointment.doctor,
      symptoms,
      diagnosis,
      notes,
      prescription: prescription || []
    });

    // Mark appointment completed
    existingAppointment.status = "Completed";
    await existingAppointment.save();

    res.status(201).json({
      success: true,
      message: "Consultation created successfully",
      data: consultation
    });

  } catch (error) {
    return sendServerError(res, error, "ConsultationController");
  }
};

// Get All Consultations
const getConsultations = async (req, res) => {
  try {
    const consultations = await Consultation.find()
      .populate("patient", "name uhid age gender phone")
      .populate("doctor", "name department speciality")
      .populate("appointment", "date time status")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: consultations.length,
      data: consultations
    });

  } catch (error) {
    return sendServerError(res, error, "ConsultationController");
  }
};

// Get Consultation By ID
const getConsultationById = async (req, res) => {
  try {
    const consultation = await Consultation.findById(req.params.id)
      .populate("patient", "name uhid age gender phone")
      .populate("doctor", "name department speciality")
      .populate("appointment", "date time status");

    if (!consultation) {
      return res.status(404).json({
        success: false,
        message: "Consultation not found"
      });
    }

    res.status(200).json({
      success: true,
      data: consultation
    });

  } catch (error) {
    return sendServerError(res, error, "ConsultationController");
  }
};

// Get Consultations By Patient
const getPatientConsultations = async (req, res) => {
  try {
    const consultations = await Consultation.find({
      patient: req.params.patientId
    })
      .populate("doctor", "name department speciality")
      .populate("appointment", "date time status")
      .sort({ consultationDate: -1 });

    res.status(200).json({
      success: true,
      count: consultations.length,
      data: consultations
    });

  } catch (error) {
    return sendServerError(res, error, "ConsultationController");
  }
};

module.exports = {
  createConsultation,
  getConsultations,
  getConsultationById,
  getPatientConsultations
};
