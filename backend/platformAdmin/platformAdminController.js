
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import {
  getPlatformAdminByEmail,
  updatePlatformAdminLastLogin,
} from "./platformAdminModel.js";

import {
  getPlatformDashboardStats,
} from "./platformAdminDashboardModel.js";

import {
  getPlatformBusinesses,
} from "./platformBusinessModel.js";

import {
  getPlatformBusinessDetails,
} from "./platformBusinessDetailsModel.js";

// Platform administrator login.
export async function platformAdminLogin(req, res) {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const admin = await getPlatformAdminByEmail(
      email.trim().toLowerCase()
    );

    if (!admin || !admin.is_active) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      admin.password
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured.");
    }

    const token = jwt.sign(
      {
        id: admin.id,
        role: admin.role,
        accountType: "platform_admin",
      },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    await updatePlatformAdminLastLogin(admin.id);

    return res.json({
      success: true,
      message: "Platform administrator login successful.",
      token,
      admin: {
        id: admin.id,
        full_name: admin.full_name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("Platform administrator login error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to complete platform administrator login.",
    });
  }
}


// Return the currently authenticated platform administrator.
export async function getPlatformAdminProfile(req, res) {
  return res.json({
    success: true,
    admin: {
      id: req.platformAdmin.id,
      full_name: req.platformAdmin.full_name,
      email: req.platformAdmin.email,
      role: req.platformAdmin.role,
      is_active: req.platformAdmin.is_active,
      last_login: req.platformAdmin.last_login,
    },
  });
}

// Return platform-wide dashboard statistics.
export async function getPlatformDashboardOverview(req, res) {
  try {
    const stats = await getPlatformDashboardStats();

    return res.json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error("Platform dashboard statistics error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve platform dashboard statistics.",
    });
  }
}


// Retrieve businesses for the platform administrator.
export async function getPlatformBusinessesList(req, res) {
  try {
    const {
      search = "",
      status = "",
      page = 1,
      limit = 10,
    } = req.query;

    const result = await getPlatformBusinesses({
      search,
      status,
      page,
      limit,
    });

    return res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Platform businesses retrieval error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve platform businesses.",
    });
  }
}

// Retrieve detailed information about a specific business.
export async function getPlatformBusinessDetailsView(req, res) {
  try {
    const businessId = Number(req.params.businessId);

    if (!Number.isInteger(businessId) || businessId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid business ID.",
      });
    }

    const details = await getPlatformBusinessDetails(businessId);

    if (!details) {
      return res.status(404).json({
        success: false,
        message: "Business not found.",
      });
    }

    return res.status(200).json({
      success: true,
      details,
    });
  } catch (error) {
    console.error("Platform business details error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve business details.",
    });
  }
}