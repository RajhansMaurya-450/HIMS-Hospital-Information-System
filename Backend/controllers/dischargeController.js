
const mongoose = require("mongoose");
const Discharge = require("../models/Discharge");
const Admission = require("../models/Admission");
const Bill = require("../models/Bill");
const Bed = require("../models/Bed");
const { sendServerError } = require("../utils/errorResponse");

// Initiate Discharge
const initiateDischarge = async (req, res) => {
  try {
    const {
      admission,
      diagnosis,
      summary,
      advice,
      followUp
    } = req.body;

    if (!admission || !diagnosis || !summary || !advice) {
      return res.status(400).json({
        success: false,
        message: "Admission, diagnosis, summary and advice are required"
      });
    }

    if (!mongoose.isValidObjectId(admission)) {
      return res.status(400).json({
        success: false,
        message: "Invalid admission ID"
      });
    }

    const existingAdmission = await Admission.findOne({
      _id: admission,
      status: "Admitted"
    });

    if (!existingAdmission) {
      return res.status(404).json({
        success: false,
        message: "Active admission not found"
      });
    }

    const existingDischarge = await Discharge.findOne({ admission });

    if (existingDischarge) {
      return res.status(409).json({
        success: false,
        message: "Discharge already initiated for this admission"
      });
    }

    const discharge = await Discharge.create({
      admission,
      patient: existingAdmission.patient,
      diagnosis,
      summary,
      advice,
      followUp,
      initiatedBy: req.user.id
    });

    res.status(201).json({
      success: true,
      message: "Discharge initiated successfully",
      data: discharge
    });

  } catch (error) {
    return sendServerError(res, error, "DischargeController");
  }
};

// Finalise Discharge (Admin Only)
const finaliseDischarge = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { override, overrideReason } = req.body;

    if (
      override !== undefined &&
      typeof override !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "Override must be true or false"
      });
    }

    if (override === true && !overrideReason?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Override reason is required"
      });
    }

    let finalisedDischarge;

    await session.withTransaction(async () => {
      const discharge = await Discharge.findOne({
        _id: req.params.id,
        status: "Initiated"
      }).session(session);

      if (!discharge) {
        throw new Error("Pending discharge not found");
      }

      const admission = await Admission.findOne({
        _id: discharge.admission,
        status: "Admitted"
      }).session(session);

      if (!admission) {
        throw new Error("Active admission not found");
      }

      const bill = await Bill.findOne({
        admission: admission._id
      }).session(session);

      if (!bill) {
        throw new Error("Bill not found. Create a bill before discharge");
      }

      if (bill.balance > 0 && override !== true) {
        throw new Error(
          `Outstanding balance of ${bill.balance} must be settled before discharge`
        );
      }

      // Release occupied bed
      const releasedBed = await Bed.findOneAndUpdate(
        {
          _id: admission.bed,
          status: "Occupied"
        },
        {
          $set: { status: "Available" }
        },
        {
          new: true,
          session
        }
      );

      if (!releasedBed) {
        throw new Error("Occupied bed not found. Cannot release bed");
      }

      admission.status = "Discharged";
      admission.dischargeDate = new Date();
      await admission.save({ session });

      discharge.status = "Discharged";
      discharge.dischargeDate = new Date();
      discharge.finalisedBy = req.user.id;
      discharge.overrideUsed = override === true;
      discharge.overrideReason =
        override === true ? overrideReason.trim() : null;

      await discharge.save({ session });

      finalisedDischarge = discharge;
    });

    res.status(200).json({
      success: true,
      message: "Patient discharged and bed released successfully",
      data: finalisedDischarge
    });

  } catch (error) {
    const knownErrors = [
      "Pending discharge not found",
      "Active admission not found",
      "Bill not found. Create a bill before discharge",
      "Occupied bed not found. Cannot release bed"
    ];

    const isBalanceError = error.message.startsWith(
      "Outstanding balance"
    );

    return sendServerError(res, error, "DischargeController.finaliseDischarge", {
      isClientError: knownErrors.includes(error.message) || isBalanceError,
    });

  } finally {
    await session.endSession();
  }
};

// Get All Discharges
const getDischarges = async (req, res) => {
  try {
    const { status } = req.query;

    const filter = {};

    if (status) {
      filter.status = status;
    }

    const discharges = await Discharge.find(filter)
      .populate("patient", "name uhid phone")
      .populate("admission", "admissionDate status")
      .populate("initiatedBy", "name role")
      .populate("finalisedBy", "name role")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: discharges.length,
      data: discharges
    });

  } catch (error) {
    return sendServerError(res, error, "DischargeController");
  }
};

// Get Discharge By ID
const getDischargeById = async (req, res) => {
  try {
    const discharge = await Discharge.findById(req.params.id)
      .populate("patient", "name uhid phone age gender")
      .populate("admission", "admissionDate dischargeDate status bed")
      .populate("initiatedBy", "name role")
      .populate("finalisedBy", "name role");

    if (!discharge) {
      return res.status(404).json({
        success: false,
        message: "Discharge record not found"
      });
    }

    res.status(200).json({
      success: true,
      data: discharge
    });

  } catch (error) {
    return sendServerError(res, error, "DischargeController");
  }
};

module.exports = {
  initiateDischarge,
  finaliseDischarge,
  getDischarges,
  getDischargeById
};
