
const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const Appointment = require("../models/Appointment");
const Admission = require("../models/Admission");
const Bed = require("../models/Bed");
const Bill = require("../models/Bill");
const { sendServerError } = require("../utils/errorResponse");

const getDashboardStats = async (req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const [
      totalPatients,
      totalDoctors,
      todayAppointments,
      activeAdmissions,
      totalBeds,
      availableBeds,
      occupiedBeds,
      pendingBills,
      billingSummary,
      recentAppointments,
      recentAdmissions,
    ] = await Promise.all([
      Patient.countDocuments({ isActive: true }),

      Doctor.countDocuments({ isActive: true }),

      Appointment.countDocuments({
        date: { $gte: startOfDay, $lte: endOfDay },
        status: { $ne: "Cancelled" },
      }),

      Admission.countDocuments({ status: "Admitted" }),

      Bed.countDocuments(),

      Bed.countDocuments({ status: "Available" }),

      Bed.countDocuments({ status: "Occupied" }),

      Bill.countDocuments({
        paymentStatus: { $in: ["Unpaid", "Partially Paid"] },
      }),

      Bill.aggregate([
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$amountPaid" },
            pendingAmount: { $sum: "$balance" },
          },
        },
      ]),

      Appointment.find()
        .populate("patient", "name uhid")
        .populate("doctor", "name")
        .sort({ createdAt: -1 })
        .limit(5),

      Admission.find()
        .populate("patient", "name uhid")
        .populate("doctor", "name")
        .populate("bed", "bedNumber")
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    const { totalRevenue = 0, pendingAmount = 0 } =
      billingSummary[0] || {};

    res.status(200).json({
      success: true,
      data: {
        totalPatients,
        totalDoctors,
        todayAppointments,
        activeAdmissions,
        totalBeds,
        availableBeds,
        occupiedBeds,
        pendingBills,
        totalRevenue,
        pendingAmount,
        recentAppointments,
        recentAdmissions,
      },
    });
  } catch (error) {
    return sendServerError(res, error, "Dashboard.getStats", {
      fallbackMessage: "Failed to fetch dashboard statistics",
    });
  }
};

module.exports = { getDashboardStats };
