
import {
  getPlatformAuditLogs,
} from "./platformAuditLogsModel.js";

// Retrieve platform audit logs.
export async function getPlatformAuditLogsView(req, res) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 20)
    );

    const search = String(req.query.search || "").trim();
    const action = String(req.query.action || "").trim();

    const result = await getPlatformAuditLogs({
      search,
      action,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Get platform audit logs error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve platform audit logs.",
    });
  }
}
