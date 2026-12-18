
const mongoose = require("mongoose");

const dischargeSchema = new mongoose.Schema(
  {
    admission: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admission",
      required: true,
      unique: true
    },
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true
    },
    dischargeDate: {
      type: Date,
      default: null
    },
    diagnosis: {
      type: String,
      required: true,
      trim: true
    },
    summary: {
      type: String,
      required: true,
      trim: true
    },
    advice: {
      type: String,
      required: true,
      trim: true
    },
    followUp: {
      type: String,
      trim: true
    },
    status: {
      type: String,
      enum: ["Initiated", "Discharged"],
      default: "Initiated"
    },
    initiatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    finalisedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    overrideUsed: {
      type: Boolean,
      default: false
    },
    overrideReason: {
      type: String,
      default: null
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Discharge", dischargeSchema);
