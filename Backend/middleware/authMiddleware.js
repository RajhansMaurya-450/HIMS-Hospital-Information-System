const jwt = require("jsonwebtoken");
const User = require("../models/User");
const crypto = require("crypto");
const TokenBlacklist = require("../models/TokenBlacklist");

const protect = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Not authorized. Token missing."
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const blacklistedToken = await TokenBlacklist.findOne({
            tokenHash,
        });

        if (blacklistedToken) {
            return res.status(401).json({
                success: false,
                message: "Token has been revoked. Please login again.",
            });
        }

        const user = await User.findById(decoded.id).select("-password");

        if (!user || !user.active) {
            return res.status(401).json({
                success: false,
                message: "User not found or account inactive"
            });
        }

        req.user = {
            id: user._id,
            role: user.role
        };

        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
    }
};

module.exports = { protect };