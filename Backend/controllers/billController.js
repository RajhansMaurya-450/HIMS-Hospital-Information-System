
const Bill = require("../models/Bill");
const Admission = require("../models/Admission");
const { sendServerError } = require("../utils/errorResponse");

// Create Bill
const createBill = async (req, res) => {
  try {
    const {
      admission,
      items,
      discount = 0,
      tax = 0
    } = req.body;

    if (!admission || !items || !items.length) {
      return res.status(400).json({
        success: false,
        message: "Admission and at least one bill item are required"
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

    const existingBill = await Bill.findOne({ admission });

    if (existingBill) {
      return res.status(409).json({
        success: false,
        message: "Bill already exists for this admission"
      });
    }

    if (
      !Number.isFinite(discount) ||
      !Number.isFinite(tax) ||
      discount < 0 ||
      tax < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid discount or tax amount"
      });
    }

    const validCategories = [
      "Consultation",
      "Room/Bed",
      "Procedure",
      "Lab",
      "Pharmacy",
      "Other"
    ];

    let subtotal = 0;

    const billItems = [];

    for (const item of items) {
      if (
        !item.description ||
        !validCategories.includes(item.category) ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        !Number.isFinite(item.unitPrice) ||
        item.unitPrice < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid bill item details"
        });
      }

      const total = Number(
        (item.quantity * item.unitPrice).toFixed(2)
      );

      subtotal += total;

      billItems.push({
        description: item.description,
        category: item.category,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        total
      });
    }

    subtotal = Number(subtotal.toFixed(2));

    if (discount > subtotal) {
      return res.status(400).json({
        success: false,
        message: "Discount cannot exceed subtotal"
      });
    }

    const grandTotal = Number(
      (subtotal - discount + tax).toFixed(2)
    );

    const bill = await Bill.create({
      patient: existingAdmission.patient,
      admission,
      items: billItems,
      subtotal,
      discount,
      tax,
      grandTotal,
      amountPaid: 0,
      balance: grandTotal,
      paymentStatus: grandTotal === 0 ? "Paid" : "Unpaid"
    });

    res.status(201).json({
      success: true,
      message: "Bill created successfully",
      data: bill
    });

  } catch (error) {
    return sendServerError(res, error, "BillController");
  }
};

// Get All Bills
const getBills = async (req, res) => {
  try {
    const { paymentStatus } = req.query;
    const allowedStatuses = ["Unpaid", "Partially Paid", "Paid"];

    const filter = {};

    if (paymentStatus !== undefined) {
      if (typeof paymentStatus !== "string" || !allowedStatuses.includes(paymentStatus)) {
        return res.status(400).json({
          success: false,
          message: "Invalid payment status filter"
        });
      }
      filter.paymentStatus = paymentStatus;
    }

    const bills = await Bill.find(filter)
      .populate("patient", "name uhid phone")
      .populate("admission", "admissionDate status")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: bills.length,
      data: bills
    });

  } catch (error) {
    return sendServerError(res, error, "BillController");
  }
};

// Get Bill By ID
const getBillById = async (req, res) => {
  try {
    const bill = await Bill.findById(req.params.id)
      .populate("patient", "name uhid phone")
      .populate("admission", "admissionDate status bed");

    if (!bill) {
      return res.status(404).json({
        success: false,
        message: "Bill not found"
      });
    }

    res.status(200).json({
      success: true,
      data: bill
    });

  } catch (error) {
    return sendServerError(res, error, "BillController");
  }
};

module.exports = {
  createBill,
  getBills,
  getBillById
};
