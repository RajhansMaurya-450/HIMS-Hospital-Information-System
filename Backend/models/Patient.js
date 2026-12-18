
const mongoose = require("mongoose");
const crypto = require("crypto");

const patientSchema = new mongoose.Schema(
    {
        uhid: {
            type: String,
            unique: true,
            required: true
        },

        name: {
            type: String,
            required: true,
            trim: true
        },

        age: {
            type: Number,
            required: true,
            min: 0,
            max: 120
        },

        gender: {
            type: String,
            enum: ["Male", "Female", "Other"],
            required: true
        },

        phone: {
            type: String,
            required: true,
            trim: true
        },

        address: {
            type: String,
            required: true,
            trim: true
        },

        emergencyContact: {
            type: String,
            required: true,
            trim: true
        },
        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

// Generate unique UHID before saving
patientSchema.pre("validate", function () {
    if (!this.uhid) {
        const randomId = crypto.randomBytes(3)
            .toString("hex")
            .toUpperCase();

        this.uhid = `PTID-${Date.now()}-${randomId}`;
    }
});



module.exports = mongoose.model("Patient", patientSchema);
