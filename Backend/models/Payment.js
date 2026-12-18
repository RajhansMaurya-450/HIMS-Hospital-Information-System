
const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    bill: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Bill",
      required: true
    },
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01
    },
    paymentMode: {
      type: String,
      enum: ["Cash", "Card", "UPI", "Bank Transfer"],
      required: true
    },
    reference: {
      type: String,
      trim: true
    },
    paymentDate: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ["Successful", "Failed"],
      default: "Successful"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Payment", paymentSchema);
