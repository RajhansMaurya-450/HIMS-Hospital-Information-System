
const mongoose = require("mongoose");
const Bill = require("../models/Bill");
const Payment = require("../models/Payment");
const { sendServerError } = require("../utils/errorResponse");

// Record Payment
const recordPayment = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { bill, amount, paymentMode, reference } = req.body;

    if (!bill || !amount || !paymentMode) {
      return res.status(400).json({
        success: false,
        message: "Bill, amount and payment mode are required"
      });
    }

    if (!mongoose.isValidObjectId(bill)) {
      return res.status(400).json({
        success: false,
        message: "Invalid bill ID"
      });
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Payment amount must be greater than zero"
      });
    }

    const allowedModes = [
      "Cash",
      "Card",
      "UPI",
      "Bank Transfer"
    ];

    if (!allowedModes.includes(paymentMode)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment mode"
      });
    }

    let createdPayment;

    await session.withTransaction(async () => {
      // Find and lock bill balance through conditional update
      const updatedBill = await Bill.findOneAndUpdate(
        {
          _id: bill,
          $expr: {
            $gte: [
              { $round: ["$balance", 2] },
              amount
            ]
          }
        },
        {
          $inc: {
            amountPaid: amount,
            balance: -amount
          }
        },
        {
          new: true,
          session
        }
      );

      if (!updatedBill) {
        const existingBill = await Bill.findById(bill).session(session);

        if (!existingBill) {
          throw new Error("Bill not found");
        }

        throw new Error("Payment exceeds outstanding balance");
      }

      // Update payment status
      if (updatedBill.balance <= 0.001) {
        updatedBill.balance = 0;
        updatedBill.paymentStatus = "Paid";
      } else {
        updatedBill.paymentStatus = "Partially Paid";
      }

      await updatedBill.save({ session });

      const payment = await Payment.create(
        [
          {
            bill,
            patient: updatedBill.patient,
            amount,
            paymentMode,
            reference,
            status: "Successful"
          }
        ],
        { session }
      );

      createdPayment = payment[0];
    });

    res.status(201).json({
      success: true,
      message: "Payment recorded successfully",
      data: createdPayment
    });

  } catch (error) {
    const isClientError = [
      "Bill not found",
      "Payment exceeds outstanding balance"
    ].includes(error.message);

    return sendServerError(res, error, "Payment.recordPayment", {
      isClientError,
    });

  } finally {
    await session.endSession();
  }
};

// Get Payment History
const getPayments = async (req, res) => {
  try {
    const filter = {};

    if (req.query.bill !== undefined) {
      if (typeof req.query.bill !== "string" || !mongoose.isValidObjectId(req.query.bill)) {
        return res.status(400).json({
          success: false,
          message: "Invalid bill ID filter"
        });
      }
      filter.bill = req.query.bill;
    }

    if (req.query.patient !== undefined) {
      if (typeof req.query.patient !== "string" || !mongoose.isValidObjectId(req.query.patient)) {
        return res.status(400).json({
          success: false,
          message: "Invalid patient ID filter"
        });
      }
      filter.patient = req.query.patient;
    }

    const payments = await Payment.find(filter)
      .populate("bill", "grandTotal balance paymentStatus")
      .populate("patient", "name uhid")
      .sort({ paymentDate: -1 });

    res.status(200).json({
      success: true,
      count: payments.length,
      data: payments
    });

  } catch (error) {
    return sendServerError(res, error, "Payment.getPayments");
  }
};

module.exports = {
  recordPayment,
  getPayments
};
