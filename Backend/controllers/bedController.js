
const Bed = require("../models/Bed");
const { sendServerError } = require("../utils/errorResponse");
const { escapeRegex } = require("../utils/regexHelper");

// Create Bed (Admin Only)
const createBed = async (req, res) => {
  try {
    const { bedNumber, ward, bedType } = req.body;

    if (!bedNumber || !ward || !bedType) {
      return res.status(400).json({
        success: false,
        message: "Bed number, ward and bed type are required"
      });
    }

    const existingBed = await Bed.findOne({ bedNumber });

    if (existingBed) {
      return res.status(409).json({
        success: false,
        message: "Bed number already exists"
      });
    }

    const bed = await Bed.create({
      bedNumber,
      ward,
      bedType
    });

    res.status(201).json({
      success: true,
      message: "Bed created successfully",
      data: bed
    });
  } catch (error) {
    return sendServerError(res, error, "BedController");
  }
};


 // Get All Beds
const getBeds = async (req, res) => {
  try {
    const { status, ward, bedType, search } = req.query;

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = 10;
    const skip = (page - 1) * limit;

    const filter = {};

    if (status) filter.status = status;
    const safeWard = escapeRegex(ward);
    if (safeWard) {
      filter.ward = { $regex: safeWard, $options: "i" };
    }
    if (bedType) filter.bedType = bedType;

    const safeSearch = escapeRegex(search);
    if (safeSearch) {
      const searchRegex = {
        $regex: safeSearch,
        $options: "i"
      };

      filter.$or = [
        { bedNumber: searchRegex },
        { ward: searchRegex }
      ];
    }

    const [beds, totalRecords] = await Promise.all([
      Bed.find(filter)
        .sort({ bedNumber: 1, _id: 1 })
        .skip(skip)
        .limit(limit),

      Bed.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(totalRecords / limit);

    res.status(200).json({
      success: true,
      count: totalRecords,
      data: beds,
      pagination: {
        totalRecords,
        currentPage: page,
        totalPages,
        limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    });

  } catch (error) {
    return sendServerError(res, error, "BedController");
  }
};


// Update Bed (Admin Only)
const updateBed = async (req, res) => {
  try {
    const { bedNumber, ward, bedType, status } = req.body;

    const bed = await Bed.findById(req.params.id);

    if (!bed) {
      return res.status(404).json({
        success: false,
        message: "Bed not found"
      });
    }

    const allowedStatuses = [
      "Available",
      "Occupied",
      "Cleaning",
      "Maintenance"
    ];

    const allowedBedTypes = [
      "General",
      "Semi-Private",
      "Private",
      "ICU"
    ];

    if (bedType && !allowedBedTypes.includes(bedType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid bed type"
      });
    }

    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid bed status"
      });
    }

    // Prevent manually changing an occupied bed
    if (
      bed.status === "Occupied" &&
      status &&
      status !== "Occupied"
    ) {
      return res.status(400).json({
        success: false,
        message: "Occupied bed status can only be changed through discharge"
      });
    }

    // Prevent manually occupying an available bed
    if (
      status === "Occupied" &&
      bed.status !== "Occupied"
    ) {
      return res.status(400).json({
        success: false,
        message: "Bed can only be occupied through admission"
      });
    }

    if (bedNumber !== undefined) {
      const duplicateBed = await Bed.findOne({
        bedNumber,
        _id: { $ne: bed._id }
      });

      if (duplicateBed) {
        return res.status(409).json({
          success: false,
          message: "Bed number already exists"
        });
      }

      bed.bedNumber = bedNumber;
    }

    if (ward !== undefined) bed.ward = ward;
    if (bedType !== undefined) bed.bedType = bedType;

    // Only allow non-occupied status changes
    if (status !== undefined) {
      bed.status = status;
    }

    await bed.save();

    res.status(200).json({
      success: true,
      message: "Bed updated successfully",
      data: bed
    });
  } catch (error) {
    return sendServerError(res, error, "BedController");
  }
};

module.exports = {
  createBed,
  getBeds,
  updateBed
};
