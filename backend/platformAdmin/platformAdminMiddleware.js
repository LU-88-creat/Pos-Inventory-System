
import jwt from "jsonwebtoken";
import { getPlatformAdminById } from "./platformAdminModel.js";

// Authenticate and authorize platform administrators.
export async function authenticatePlatformAdmin(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Platform administrator authentication required.",
      });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication token is missing.",
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured.");
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Ensure this token belongs to a platform administrator.
    if (
      decoded.accountType !== "platform_admin" ||
      !decoded.id
    ) {
      return res.status(403).json({
        success: false,
        message: "Access restricted to platform administrators.",
      });
    }

    // Confirm that the administrator still exists and is active.
    const admin = await getPlatformAdminById(decoded.id);

    if (!admin || !admin.is_active) {
      return res.status(403).json({
        success: false,
        message: "Platform administrator account is inactive or unavailable.",
      });
    }

    req.platformAdmin = admin;

    next();
  } catch (error) {
    if (
      error.name === "TokenExpiredError" ||
      error.name === "JsonWebTokenError" ||
      error.name === "NotBeforeError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired authentication token.",
      });
    }

    console.error("Platform admin authentication error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to authenticate platform administrator.",
    });
  }
}
