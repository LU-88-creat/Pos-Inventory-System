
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
  updatePlatformBusinessStatus,
} from "./platformBusinessModel.js";

import {
  getPlatformBusinessDetails,
} from "./platformBusinessDetailsModel.js";

import {
  getPlatformSubscriptionStats,
  getPlatformSubscriptions,
  getPlatformSubscriptionPlans,
  updatePlatformSubscriptionPlan,
} from "./platformSubscriptionsModel.js";

import { getPlatformUsers } from "./platformUsersModel.js";

import {
  getPlatformSupportTickets,
  getPlatformSupportTicketById,
  createPlatformAdminTicketReply,
  updatePlatformSupportTicketStatus,
  getAvailablePlatformAdmins,
  assignPlatformSupportTicket,
} from "./platformSupportTicketsModel.js";

import {
  createPlatformAuditLog,
} from "./platformAuditLogsModel.js";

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


export async function updatePlatformBusinessStatusView(req, res) {
  try {
    const businessId = Number(req.params.businessId);
    const { isActive } = req.body;

    if (!Number.isInteger(businessId) || businessId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid business ID.",
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false.",
      });
    }

    const details = await getPlatformBusinessDetails(businessId);

    if (!details) {
      return res.status(404).json({
        success: false,
        message: "Business not found.",
      });
    }

    const previousStatus = Number(details.business.is_active) === 1;

    if (previousStatus === isActive) {
      return res.status(200).json({
        success: true,
        message: `Business is already ${isActive ? "active" : "inactive"}.`,
      });
    }

    const updated = await updatePlatformBusinessStatus(
      businessId,
      isActive
    );

    if (!updated) {
      return res.status(500).json({
        success: false,
        message: "Unable to update business status.",
      });
    }

    const action = isActive
      ? "BUSINESS_ACTIVATED"
      : "BUSINESS_DEACTIVATED";

    await createPlatformAuditLog({
      adminId: req.platformAdmin.id,
      action,
      description: `Business "${details.business.business_name}" (ID: ${businessId}) was ${isActive ? "activated" : "deactivated"}.`,
      ipAddress: req.ip,
    });

    return res.status(200).json({
      success: true,
      message: `Business successfully ${isActive ? "activated" : "deactivated"}.`,
    });
  } catch (error) {
    console.error("Update platform business status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update business status.",
    });
  }
}


// Retrieve subscription statistics.
export async function getPlatformSubscriptionStatsView(req, res) {
  try {
    const stats = await getPlatformSubscriptionStats();

    return res.status(200).json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error("Platform subscription stats error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve subscription statistics.",
    });
  }
}

// Retrieve paginated platform subscriptions.
export async function getPlatformSubscriptionsView(req, res) {
  try {
    const {
      search = "",
      status = "",
      planId = "",
      page = 1,
      limit = 10,
    } = req.query;

    const allowedStatuses = [
      "trial",
      "active",
      "past_due",
      "expired",
      "suspended",
      "cancelled",
    ];

    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid subscription status.",
      });
    }

    if (
      planId &&
      (!Number.isInteger(Number(planId)) || Number(planId) <= 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid subscription plan.",
      });
    }

    const result = await getPlatformSubscriptions({
      search: String(search),
      status,
      planId,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Platform subscriptions error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve subscriptions.",
    });
  }
}

// Retrieve subscription plans for platform filters.
export async function getPlatformSubscriptionPlansView(req, res) {
  try {
    const plans = await getPlatformSubscriptionPlans();

    return res.status(200).json({
      success: true,
      plans,
    });
  } catch (error) {
    console.error("Platform subscription plans error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve subscription plans.",
    });
  }
}


export async function updatePlatformSubscriptionPlanView(req, res) {
  try {
    const businessId = Number(req.params.businessId);
    const planId = Number(req.body.planId);

    if (!Number.isInteger(businessId) || businessId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid business ID.",
      });
    }

    if (!Number.isInteger(planId) || planId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid subscription plan.",
      });
    }

    const details = await getPlatformBusinessDetails(businessId);

    if (!details) {
      return res.status(404).json({
        success: false,
        message: "Business not found.",
      });
    }

    const result = await updatePlatformSubscriptionPlan({
      businessId,
      planId,
    });

    if (result.error === "SUBSCRIPTION_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Business subscription not found.",
      });
    }

    if (result.error === "PLAN_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Selected subscription plan was not found or is inactive.",
      });
    }

    if (result.changed) {
      await createPlatformAuditLog({
        adminId: req.platformAdmin.id,
        action: "SUBSCRIPTION_PLAN_CHANGED",
        description:
          `Business "${details.business.business_name}" (ID: ${businessId}) ` +
          `subscription plan changed from ${result.previousPlan.plan_name} ` +
          `to ${result.newPlan.plan_name}.`,
        ipAddress: req.ip,
      });
    }

    return res.status(200).json({
      success: true,
      message: result.changed
        ? "Subscription plan changed successfully."
        : "Business is already subscribed to this plan.",
    });
  } catch (error) {
    console.error("Update platform subscription plan error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update subscription plan.",
    });
  }
}


// Get all business users across the Lux platform.
export async function getPlatformUsersView(req, res) {
  try {
    const {
      search = "",
      role = "",
      status = "",
      page = 1,
      limit = 10,
    } = req.query;

    const allowedRoles = [
      "administrator",
      "cashier",
      "storekeeper",
    ];

    if (role && !allowedRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user role.",
      });
    }

    if (status && !["active", "inactive"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user status.",
      });
    }

    const result = await getPlatformUsers({
      search,
      role,
      status,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Get platform users error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve platform users.",
    });
  }
}

// Retrieve support tickets across all Lux businesses.
export async function getPlatformSupportTicketsView(req, res) {
  try {
    const {
      search = "",
      status = "",
      priority = "",
      page = 1,
      limit = 10,
    } = req.query;

    const allowedStatuses = [
      "open",
      "in_progress",
      "resolved",
      "closed",
    ];

    const allowedPriorities = [
      "low",
      "normal",
      "high",
      "urgent",
    ];

    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket status.",
      });
    }

    if (priority && !allowedPriorities.includes(priority)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket priority.",
      });
    }

    const result = await getPlatformSupportTickets({
      search,
      status,
      priority,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Get platform support tickets error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve support tickets.",
    });
  }
}


 // Retrieve one support ticket and its conversation.
export async function getPlatformSupportTicketDetailsView(req, res) {
  try {
    const ticketId = Number(req.params.ticketId);

    if (!Number.isInteger(ticketId) || ticketId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid support ticket ID.",
      });
    }

    const ticket = await getPlatformSupportTicketById(ticketId);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Support ticket not found.",
      });
    }

    return res.status(200).json({
      success: true,
      ticket,
    });
  } catch (error) {
    console.error("Get support ticket details error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve support ticket details.",
    });
  }
}

// Send a reply to a support ticket.

export async function createPlatformAdminTicketReplyView(req, res) {
  try {
    const ticketId = Number(req.params.ticketId);
    const adminId = req.platformAdmin.id;
    const message = String(req.body.message || "").trim();

    if (!Number.isInteger(ticketId) || ticketId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid support ticket ID.",
      });
    }

    if (!message) {
      return res.status(400).json({
        success: false,
        message: "Reply message is required.",
      });
    }

    const ticket = await getPlatformSupportTicketById(ticketId);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Support ticket not found.",
      });
    }

    const replyId = await createPlatformAdminTicketReply({
      ticketId,
      adminId,
      message,
    });

    // Record the administrator reply in platform audit logs.
    await createPlatformAuditLog({
      adminId,
      action: "TICKET_REPLY_SENT",
      description: `Administrator sent a reply to support ticket #${ticketId} (Reply ID: ${replyId}).`,
      ipAddress: req.ip,
    });

    return res.status(201).json({
      success: true,
      message: "Reply sent successfully.",
      replyId,
    });
  } catch (error) {
    console.error("Create support ticket reply error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to send support ticket reply.",
    });
  }
}



export async function updatePlatformSupportTicketStatusView(req, res) {
  try {
    const ticketId = Number(req.params.ticketId);
    const { status } = req.body;

    const allowedStatuses = [
      "open",
      "in_progress",
      "resolved",
      "closed",
    ];

    if (!Number.isInteger(ticketId) || ticketId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid support ticket ID.",
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid support ticket status.",
      });
    }

    const ticket = await getPlatformSupportTicketById(ticketId);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Support ticket not found.",
      });
    }

    const previousStatus = ticket.status;

    await updatePlatformSupportTicketStatus({
      ticketId,
      status,
    });

    // Record the status change in platform audit logs.
    if (previousStatus !== status) {
      await createPlatformAuditLog({
        adminId: req.platformAdmin.id,
        action: "TICKET_STATUS_UPDATED",
        description: `Support ticket #${ticketId} status changed from ${previousStatus} to ${status}.`,
        ipAddress: req.ip,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Support ticket status updated successfully.",
    });
  } catch (error) {
    console.error("Update support ticket status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update support ticket status.",
    });
  }
}



// Retrieve active administrators available for ticket assignment.
export async function getAvailablePlatformAdminsView(req, res) {
  try {
    const admins = await getAvailablePlatformAdmins();

    return res.status(200).json({
      success: true,
      admins,
    });
  } catch (error) {
    console.error("Get available platform admins error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve platform administrators.",
    });
  }
}

// Assign a support ticket to an active platform administrator.
export async function assignPlatformSupportTicketView(req, res) {
  try {
    const ticketId = Number(req.params.ticketId);
    const adminId = Number(req.body.adminId);

    if (!Number.isInteger(ticketId) || ticketId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid support ticket ID.",
      });
    }

    if (!Number.isInteger(adminId) || adminId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid administrator.",
      });
    }

    const ticket = await getPlatformSupportTicketById(ticketId);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Support ticket not found.",
      });
    }

    const admins = await getAvailablePlatformAdmins();

    const selectedAdmin = admins.find(
      (admin) => admin.id === adminId
    );

    if (!selectedAdmin) {
      return res.status(404).json({
        success: false,
        message: "Selected administrator is unavailable.",
      });
    }

    await assignPlatformSupportTicket({ ticketId, adminId });

// Record the assignment in the platform audit logs.
await createPlatformAuditLog({
  adminId: req.platformAdmin.id,
  action: "TICKET_ASSIGNED",
  description: `Support ticket #${ticketId} assigned to ${selectedAdmin.full_name}.`,
  ipAddress: req.ip,
});



    return res.status(200).json({
      success: true,
      message: "Support ticket assigned successfully.",
      admin: selectedAdmin,
    });
  } catch (error) {
    console.error("Assign support ticket error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to assign support ticket.",
    });
  }
}
