
const mongoose = require("mongoose");

const bedSchema = new mongoose.Schema(
  {
    bedNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    ward: {
      type: String,
      required: true,
      trim: true
    },
    bedType: {
      type: String,
      enum: ["General", "Semi-Private", "Private", "ICU"],
      required: true
    },
    status: {
      type: String,
      enum: ["Available", "Occupied", "Maintenance", "Cleaning"],
      default: "Available"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Bed", bedSchema);
