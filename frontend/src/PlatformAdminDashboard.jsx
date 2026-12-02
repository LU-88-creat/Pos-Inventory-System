
import { useEffect, useState } from "react";

import {
  LayoutDashboard,
  Building2,
  Users,
  CreditCard,
  Headset,
  ShieldCheck,
  LogOut,
} from "lucide-react";

function PlatformAdminDashboard({ admin, token, onLogout }) {
  // ==================================================
  // CONFIGURATION
  // ==================================================

  const API = `${import.meta.env.VITE_API_URL}/platform-admin`;

  const menuItems = [
    { label: "Overview", icon: LayoutDashboard },
    { label: "Businesses", icon: Building2 },
    { label: "Platform Users", icon: Users },
    { label: "Subscriptions", icon: CreditCard },
    { label: "Support Tickets", icon: Headset },
    { label: "Audit Logs", icon: ShieldCheck },
  ];

  // ==================================================
  // DASHBOARD STATE
  // ==================================================

  const [stats, setStats] = useState({
    totalBusinesses: 0,
    totalUsers: 0,
    activeSubscriptions: 0,
    openTickets: 0,
  });

  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState("");

  const [activeSection, setActiveSection] = useState("Overview");

  // ==================================================
  // BUSINESSES STATE
  // ==================================================

  const [businesses, setBusinesses] = useState([]);
  const [businessSearch, setBusinessSearch] = useState("");
  const [businessStatus, setBusinessStatus] = useState("");
  const [businessPage, setBusinessPage] = useState(1);

  const [businessPagination, setBusinessPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
  });

  const [businessesLoading, setBusinessesLoading] = useState(false);
  const [businessesError, setBusinessesError] = useState("");
  const [updatingBusinessId, setUpdatingBusinessId] = useState(null);

  // ==================================================
  // BUSINESS DETAILS STATE
  // ==================================================

  const [selectedBusinessId, setSelectedBusinessId] = useState(null);

  const [businessDetails, setBusinessDetails] = useState(null);
  const [businessDetailsLoading, setBusinessDetailsLoading] =
    useState(false);
  const [businessDetailsError, setBusinessDetailsError] = useState("");
  const [businessDetailsRefreshKey, setBusinessDetailsRefreshKey] = useState(0);

  // ==================================================
  // PLATFORM USERS STATE
  // ==================================================

  const [platformUsers, setPlatformUsers] = useState([]);
  const [platformUsersSearch, setPlatformUsersSearch] = useState("");
  const [platformUsersRole, setPlatformUsersRole] = useState("");
  const [platformUsersStatus, setPlatformUsersStatus] = useState("");
  const [platformUsersPage, setPlatformUsersPage] = useState(1);

  const [platformUsersPagination, setPlatformUsersPagination] =
    useState({
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
    });

  const [platformUsersLoading, setPlatformUsersLoading] =
    useState(false);
  const [platformUsersError, setPlatformUsersError] = useState("");


  // ==================================================
  // SUPPORT TICKETS STATE
  // ==================================================

  const [supportTickets, setSupportTickets] = useState([]);
  const [supportTicketSearch, setSupportTicketSearch] = useState("");
  const [supportTicketStatus, setSupportTicketStatus] = useState("");
  const [supportTicketPriority, setSupportTicketPriority] = useState("");
  const [supportTicketPage, setSupportTicketPage] = useState(1);

  const [supportTicketPagination, setSupportTicketPagination] =
    useState({
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
    });

  const [supportTicketsLoading, setSupportTicketsLoading] =
    useState(false);
  const [supportTicketsError, setSupportTicketsError] = useState("");
  // Selected support ticket and conversation.
  const [selectedSupportTicket, setSelectedSupportTicket] = useState(null);

  const [supportTicketDetailsLoading, setSupportTicketDetailsLoading] =
    useState(false);

  const [supportTicketDetailsError, setSupportTicketDetailsError] =
    useState("");

  const [supportReplyMessage, setSupportReplyMessage] = useState("");

  const [supportReplyLoading, setSupportReplyLoading] = useState(false);

  const [supportStatusLoading, setSupportStatusLoading] = useState(false);
  // Available platform administrators for ticket assignment.
  const [supportTicketAdmins, setSupportTicketAdmins] = useState([]);
  const [supportAssignmentLoading, setSupportAssignmentLoading] =
    useState(false);

  // ==================================================
  // AUDIT LOGS STATE
  // ==================================================

  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLogSearch, setAuditLogSearch] = useState("");
  const [auditLogAction, setAuditLogAction] = useState("");
  const [auditLogPage, setAuditLogPage] = useState(1);

  const [auditLogPagination, setAuditLogPagination] = useState({
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 0,
  });

  const [auditLogsLoading, setAuditLogsLoading] = useState(false);
  const [auditLogsError, setAuditLogsError] = useState("");  


  // ==================================================
  // SUBSCRIPTIONS STATE
  // ==================================================

  const [subscriptions, setSubscriptions] = useState([]);
  const [subscriptionPlans, setSubscriptionPlans] = useState([]);

  const [subscriptionStats, setSubscriptionStats] = useState({
    total: 0,
    active: 0,
    trial: 0,
    expired: 0,
    cancelled: 0,
    past_due: 0,
    suspended: 0,
  });

  const [subscriptionSearch, setSubscriptionSearch] = useState("");
  const [subscriptionStatus, setSubscriptionStatus] = useState("");
  const [subscriptionPlanId, setSubscriptionPlanId] = useState("");
  const [subscriptionPage, setSubscriptionPage] = useState(1);

  const [subscriptionPagination, setSubscriptionPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
  });

  const [subscriptionsLoading, setSubscriptionsLoading] = useState(false);
  const [subscriptionsError, setSubscriptionsError] = useState("");
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [updatingSubscriptionPlan, setUpdatingSubscriptionPlan] = useState(false);

  // ==================================================
  // LOAD DASHBOARD STATISTICS
  // ==================================================

  useEffect(() => {
    async function loadDashboardStats() {
      try {
        setStatsLoading(true);
        setStatsError("");

        const response = await fetch(`${API}/dashboard`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load dashboard statistics."
          );
        }

        setStats(data.stats);
      } catch (error) {
        setStatsError(error.message);
      } finally {
        setStatsLoading(false);
      }
    }

    if (token) {
      loadDashboardStats();
    }
  }, [token]);

  // ==================================================
  // LOAD BUSINESSES
  // ==================================================

  useEffect(() => {
    if (activeSection !== "Businesses") return;

    async function loadBusinesses() {
      try {
        setBusinessesLoading(true);
        setBusinessesError("");

        const params = new URLSearchParams({
          search: businessSearch,
          status: businessStatus,
          page: String(businessPage),
          limit: "10",
        });

        const response = await fetch(
          `${API}/businesses?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load businesses."
          );
        }

        setBusinesses(data.businesses);
        setBusinessPagination(data.pagination);
      } catch (error) {
        setBusinessesError(error.message);
      } finally {
        setBusinessesLoading(false);
      }
    }

    if (token) {
      loadBusinesses();
    }
  }, [
    activeSection,
    businessSearch,
    businessStatus,
    businessPage,
    token,
  ]);

  // ==================================================
  // LOAD SELECTED BUSINESS DETAILS
  // ==================================================

  useEffect(() => {
    if (!selectedBusinessId || !token) return;

    async function loadBusinessDetails() {
      try {
        setBusinessDetailsLoading(true);
        setBusinessDetailsError("");
        setBusinessDetails(null);

        const response = await fetch(
          `${API}/businesses/${selectedBusinessId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load business details."
          );
        }

        setBusinessDetails(data.details);
      } catch (error) {
        setBusinessDetailsError(error.message);
      } finally {
        setBusinessDetailsLoading(false);
      }
    }

    loadBusinessDetails();
  }, [selectedBusinessId, token, businessDetailsRefreshKey]);

  // ==================================================
  // LOAD SUBSCRIPTION STATISTICS AND PLANS
  // ==================================================

  useEffect(() => {
    if (activeSection !== "Subscriptions" || !token) return;

    async function loadSubscriptionOverview() {
      try {
        setSubscriptionsError("");

        const [statsResponse, plansResponse] = await Promise.all([
          fetch(`${API}/subscriptions/stats`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),
          fetch(`${API}/subscription-plans`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),
        ]);

        const statsData = await statsResponse.json();
        const plansData = await plansResponse.json();

        if (!statsResponse.ok || !statsData.success) {
          throw new Error(
            statsData.message || "Unable to load subscription statistics."
          );
        }

        if (!plansResponse.ok || !plansData.success) {
          throw new Error(
            plansData.message || "Unable to load subscription plans."
          );
        }

        setSubscriptionStats(statsData.stats);
        setSubscriptionPlans(plansData.plans);
      } catch (error) {
        setSubscriptionsError(error.message);
      }
    }

    loadSubscriptionOverview();
  }, [activeSection, token]);

// ==================================================
// LOAD SUBSCRIPTION PLANS FOR BUSINESS DETAILS
// ==================================================

useEffect(() => {
  if (activeSection !== "Business Details" || !token) return;

  async function loadBusinessSubscriptionPlans() {
    try {
      const response = await fetch(
        `${API}/subscription-plans`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load subscription plans."
        );
      }

      setSubscriptionPlans(data.plans);
    } catch (error) {
      console.error("Load business subscription plans error:", error);
    }
  }

  loadBusinessSubscriptionPlans();
}, [activeSection, token]);

  // ==================================================
  // LOAD SUBSCRIPTION RECORDS
  // ==================================================

  useEffect(() => {
    if (activeSection !== "Subscriptions" || !token) return;

    async function loadSubscriptions() {
      try {
        setSubscriptionsLoading(true);
        setSubscriptionsError("");

        const params = new URLSearchParams({
          search: subscriptionSearch,
          status: subscriptionStatus,
          planId: subscriptionPlanId,
          page: String(subscriptionPage),
          limit: "10",
        });

        const response = await fetch(
          `${API}/subscriptions?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load subscriptions."
          );
        }

        setSubscriptions(data.subscriptions);
        setSubscriptionPagination(data.pagination);
      } catch (error) {
        setSubscriptionsError(error.message);
      } finally {
        setSubscriptionsLoading(false);
      }
    }

    loadSubscriptions();
  }, [
    activeSection,
    subscriptionSearch,
    subscriptionStatus,
    subscriptionPlanId,
    subscriptionPage,
    token,
  ]);


  // ==================================================
  // LOAD PLATFORM USERS
  // ==================================================

  useEffect(() => {
    if (activeSection !== "Platform Users" || !token) return;

    async function loadPlatformUsers() {
      try {
        setPlatformUsersLoading(true);
        setPlatformUsersError("");

        const params = new URLSearchParams({
          search: platformUsersSearch,
          role: platformUsersRole,
          status: platformUsersStatus,
          page: String(platformUsersPage),
          limit: "10",
        });

        const response = await fetch(
          `${API}/users?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load platform users."
          );
        }

        setPlatformUsers(data.users);
        setPlatformUsersPagination(data.pagination);
      } catch (error) {
        setPlatformUsersError(error.message);
      } finally {
        setPlatformUsersLoading(false);
      }
    }

    loadPlatformUsers();
  }, [
    activeSection,
    platformUsersSearch,
    platformUsersRole,
    platformUsersStatus,
    platformUsersPage,
    token,
  ]);


  // ==================================================
  // LOAD SUPPORT TICKETS
  // ==================================================

  useEffect(() => {
    if (activeSection !== "Support Tickets" || !token) return;

    async function loadSupportTickets() {
      try {
        setSupportTicketsLoading(true);
        setSupportTicketsError("");

        const params = new URLSearchParams({
          search: supportTicketSearch,
          status: supportTicketStatus,
          priority: supportTicketPriority,
          page: String(supportTicketPage),
          limit: "10",
        });

        const response = await fetch(
          `${API}/support-tickets?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load support tickets."
          );
        }

        setSupportTickets(data.tickets);
        setSupportTicketPagination(data.pagination);
      } catch (error) {
        setSupportTicketsError(error.message);
      } finally {
        setSupportTicketsLoading(false);
      }
    }

    loadSupportTickets();
  }, [
    activeSection,
    supportTicketSearch,
    supportTicketStatus,
    supportTicketPriority,
    supportTicketPage,
    token,
  ]);

  // ==================================================
  // LOAD AUDIT LOGS
  // ==================================================

  useEffect(() => {
    if (activeSection !== "Audit Logs" || !token) return;

    async function loadAuditLogs() {
      try {
        setAuditLogsLoading(true);
        setAuditLogsError("");

        const params = new URLSearchParams({
          search: auditLogSearch,
          action: auditLogAction,
          page: String(auditLogPage),
          limit: "20",
        });

        const response = await fetch(
          `${API}/audit-logs?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load audit logs."
          );
        }

        setAuditLogs(data.logs || data.auditLogs || []);
        setAuditLogPagination(data.pagination);
      } catch (error) {
        setAuditLogsError(error.message);
      } finally {
        setAuditLogsLoading(false);
      }
    }

    loadAuditLogs();
  }, [
    activeSection,
    auditLogSearch,
    auditLogAction,
    auditLogPage,
    token,
  ]);


// Load one support ticket and its conversation.
const openSupportTicket = async (ticketId) => {
  try {
    setSupportTicketDetailsLoading(true);
    setSupportTicketDetailsError("");
    setSelectedSupportTicket(null);
    setSupportReplyMessage("");

    const response = await fetch(
      `${API}/support-tickets/${ticketId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.message || "Unable to load support ticket."
      );
    }

    setSelectedSupportTicket(data.ticket);
    // Load active platform administrators for ticket assignment.
const adminsResponse = await fetch(
  `${API}/support-ticket-admins`,
  {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  }
);

const adminsData = await adminsResponse.json();

if (!adminsResponse.ok || !adminsData.success) {
  throw new Error(
    adminsData.message || "Unable to load platform administrators."
  );
}

setSupportTicketAdmins(adminsData.admins || []);
  } catch (error) {
    setSupportTicketDetailsError(error.message);
  } finally {
    setSupportTicketDetailsLoading(false);
  }
};


// Send an administrator reply to a support ticket.
const sendSupportTicketReply = async () => {
  if (!selectedSupportTicket || !supportReplyMessage.trim()) {
    return;
  }

  try {
    setSupportReplyLoading(true);
    setSupportTicketDetailsError("");

    const response = await fetch(
      `${API}/support-tickets/${selectedSupportTicket.id}/replies`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: supportReplyMessage.trim(),
        }),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.message || "Unable to send reply."
      );
    }

    setSupportReplyMessage("");

    await openSupportTicket(selectedSupportTicket.id);
  } catch (error) {
    setSupportTicketDetailsError(error.message);
  } finally {
    setSupportReplyLoading(false);
  }
};


// Update the status of a support ticket.
const updateSupportTicketStatus = async (newStatus) => {
  if (!selectedSupportTicket) return;

  try {
    setSupportStatusLoading(true);
    setSupportTicketDetailsError("");

    const response = await fetch(
      `${API}/support-tickets/${selectedSupportTicket.id}/status`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: newStatus,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.message || "Unable to update ticket status."
      );
    }

    await openSupportTicket(selectedSupportTicket.id);
  } catch (error) {
    setSupportTicketDetailsError(error.message);
  } finally {
    setSupportStatusLoading(false);
  }
};

// Assign a support ticket to a platform administrator.
const assignSupportTicket = async (adminId) => {
  if (!selectedSupportTicket || !adminId) return;

  try {
    setSupportAssignmentLoading(true);
    setSupportTicketDetailsError("");

    const response = await fetch(
      `${API}/support-tickets/${selectedSupportTicket.id}/assign`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          adminId: Number(adminId),
        }),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.message || "Unable to assign support ticket."
      );
    }

    await openSupportTicket(selectedSupportTicket.id);
  } catch (error) {
    setSupportTicketDetailsError(error.message);
  } finally {
    setSupportAssignmentLoading(false);
  }
};

// ==================================================
// ACTIVATE / DEACTIVATE BUSINESS
// ==================================================

async function handleBusinessStatusChange(business) {
  const currentlyActive = Number(business.is_active) === 1;
  const newStatus = !currentlyActive;

  const action = newStatus ? "activate" : "deactivate";

  const confirmed = window.confirm(
    `Are you sure you want to ${action} ${business.business_name}?`
  );

  if (!confirmed) return;

  try {
    setUpdatingBusinessId(business.id);

    const response = await fetch(
      `${API}/businesses/${business.id}/status`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          isActive: newStatus,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.message || `Unable to ${action} business.`
      );
    }

    // Update the displayed business status.
    setBusinesses((previousBusinesses) =>
      previousBusinesses.map((item) =>
        item.id === business.id
          ? { ...item, is_active: newStatus ? 1 : 0 }
          : item
      )
    );

  } catch (error) {
    alert(error.message);
  } finally {
    setUpdatingBusinessId(null);
  }
}

// ==================================================
// CHANGE BUSINESS SUBSCRIPTION PLAN
// ==================================================

async function handleSubscriptionPlanChange() {
  if (!selectedPlanId || !businessDetails?.business?.id) {
    alert("Please select a subscription plan.");
    return;
  }

  const selectedPlan = subscriptionPlans.find(
    (plan) => Number(plan.id) === Number(selectedPlanId)
  );

  if (!selectedPlan) {
    alert("Selected subscription plan is invalid.");
    return;
  }

  const confirmed = window.confirm(
    `Are you sure you want to change ${businessDetails.business.business_name} to the ${selectedPlan.plan_name} plan? This change takes effect immediately.`
  );

  if (!confirmed) return;

  try {
    setUpdatingSubscriptionPlan(true);

    const response = await fetch(
      `${API}/businesses/${businessDetails.business.id}/subscription-plan`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          planId: Number(selectedPlanId),
        }),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.message || "Unable to change subscription plan."
      );
    }

    alert(data.message);

    // Reload the latest business details.
    setBusinessDetailsRefreshKey((current) => current + 1);

  } catch (error) {
    alert(error.message);
  } finally {
    setUpdatingSubscriptionPlan(false);
  }
}

  // ==================================================
  // DASHBOARD LAYOUT
  // ==================================================

  return (
    <div className="flex min-h-screen bg-slate-50">

      {/* ==============================================
          SIDEBAR
      ============================================== */}

      <aside className="hidden w-64 flex-col bg-slate-900 text-white md:flex">

        {/* Logo */}
        <div className="border-b border-slate-700 px-6 py-6">
          <h1 className="text-2xl font-extrabold tracking-wide">
            LUX
          </h1>

          <p className="mt-1 text-xs font-semibold tracking-widest text-slate-400">
            PLATFORM ADMIN
          </p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-2 p-4">
          {menuItems.map((item) => {
            const Icon = item.icon;

            const isActive =
              activeSection === item.label ||
              (item.label === "Businesses" &&
                activeSection === "Business Details");

            return (
              <button
                key={item.label}
                type="button"
                onClick={() => setActiveSection(item.label)}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                  isActive
                    ? "bg-green-700 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon size={19} />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="border-t border-slate-700 p-4">
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-slate-300 transition hover:bg-red-500/10 hover:text-red-400"
          >
            <LogOut size={19} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* ==============================================
          MAIN CONTENT
      ============================================== */}

      <main className="min-w-0 flex-1">

        {/* Header */}
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-5 sm:px-8">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              {activeSection === "Business Details"
                ? "Business Details"
                : activeSection === "Businesses"
                ? "Businesses Management"
                : activeSection === "Subscriptions"
                ? "Subscriptions Management"
                : "Platform Overview"}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Manage and monitor the Lux SaaS platform.
            </p>
          </div>

          <div className="text-right">
            <p className="text-sm font-bold text-slate-800">
              {admin?.full_name}
            </p>

            <p className="text-xs capitalize text-slate-500">
              {admin?.role?.replace("_", " ")}
            </p>
          </div>
        </header>

        {/* ==============================================
            PAGE CONTENT
        ============================================== */}

        <div className="p-5 sm:p-8">

          {/* ============================================
              OVERVIEW SECTION
          ============================================ */}

          {activeSection === "Overview" ? (
            <>
              {/* Welcome Card */}
              <div className="rounded-2xl border border-green-100 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-green-50 p-3 text-green-700">
                    <ShieldCheck size={25} />
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-800">
                      Welcome to Lux Platform Administration
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Monitor and manage the Lux SaaS platform.
                    </p>
                  </div>
                </div>
              </div>

              {/* Statistics Error */}
              {statsError && (
                <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {statsError}
                </div>
              )}

              {/* Dashboard Statistics */}
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: "Total Businesses",
                    value: stats.totalBusinesses,
                    icon: Building2,
                  },
                  {
                    label: "Platform Users",
                    value: stats.totalUsers,
                    icon: Users,
                  },
                  {
                    label: "Active Subscriptions",
                    value: stats.activeSubscriptions,
                    icon: CreditCard,
                  },
                  {
                    label: "Open Support Tickets",
                    value: stats.openTickets,
                    icon: Headset,
                  },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                    >
                      <div className="mb-4 inline-flex rounded-xl bg-green-50 p-3 text-green-700">
                        <Icon size={23} />
                      </div>

                      <p className="text-sm font-medium text-slate-500">
                        {item.label}
                      </p>

                      <h3 className="mt-2 text-3xl font-extrabold text-slate-800">
                        {statsLoading
                          ? "..."
                          : Number(item.value || 0).toLocaleString()}
                      </h3>
                    </div>
                  );
                })}
              </div>
            </>

          ) : activeSection === "Businesses" ? (

            /* ==========================================
               BUSINESSES SECTION
            ========================================== */

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

              <h2 className="text-xl font-bold text-slate-800">
                Businesses Management
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                View and manage businesses registered on the Lux platform.
              </p>

              {/* Search and Status Filter */}
              <div className="mt-6 flex flex-col gap-4 sm:flex-row">

                <div className="relative flex-1">
                  <input
                    type="text"
                    value={businessSearch}
                    onChange={(e) => {
                      setBusinessSearch(e.target.value);
                      setBusinessPage(1);
                    }}
                    placeholder="Search by business name, email or phone..."
                    className="w-full rounded-xl border border-slate-200 py-3 pl-4 pr-4 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                  />
                </div>

                <select
                  value={businessStatus}
                  onChange={(e) => {
                    setBusinessStatus(e.target.value);
                    setBusinessPage(1);
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                >
                  <option value="">All Subscription Statuses</option>
                  <option value="trial">Trial</option>
                  <option value="active">Active</option>
                  <option value="expired">Expired</option>
                  <option value="suspended">Suspended</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              {/* Businesses Table */}
              <div className="mt-6 overflow-x-auto">
                {businessesLoading ? (
                  <p className="py-10 text-center text-sm text-slate-500">
                    Loading businesses...
                  </p>
                ) : businessesError ? (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {businessesError}
                  </div>
                ) : businesses.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500">
                    No businesses found.
                  </p>
                ) : (
                  <table className="w-full min-w-[950px] text-left text-sm">

                    <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-4">Business</th>
                        <th className="px-4 py-4">Contact</th>
                        <th className="px-4 py-4">Currency</th>
                        <th className="px-4 py-4">Subscription</th>
                        <th className="px-4 py-4">Account</th>
                        <th className="px-4 py-4">Date Created</th>
                        <th className="px-4 py-4">Actions</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {businesses.map((business) => (
                        <tr
                          key={business.id}
                          className="hover:bg-slate-50"
                        >
                          <td className="px-4 py-4 font-semibold text-slate-800">
                            {business.business_name}

                            <p className="mt-1 text-xs font-normal text-slate-400">
                              ID: {business.id}
                            </p>
                          </td>

                          <td className="px-4 py-4 text-slate-600">
                            <p>{business.email || "No email"}</p>

                            <p className="mt-1 text-xs text-slate-400">
                              {business.phone || "No phone"}
                            </p>
                          </td>

                          <td className="px-4 py-4 text-slate-600">
                            {business.currency || "KES"}
                          </td>

                          <td className="px-4 py-4">
                            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold capitalize text-blue-700">
                              {business.subscription_status || "Unknown"}
                            </span>
                          </td>

                          <td className="px-4 py-4">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                Number(business.is_active) === 1
                                  ? "bg-green-50 text-green-700"
                                  : "bg-red-50 text-red-700"
                              }`}
                            >
                              {Number(business.is_active) === 1
                                ? "Active"
                                : "Inactive"}
                            </span>
                          </td>

                          <td className="px-4 py-4 text-slate-500">
                            {business.created_at
                              ? new Date(
                                  business.created_at
                                ).toLocaleDateString()
                              : "N/A"}
                          </td>

                          <td className="whitespace-nowrap px-4 py-4">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedBusinessId(business.id);
                                setActiveSection("Business Details");
                              }}
                              className="rounded-lg bg-green-700 px-3 py-2 text-sm font-medium text-white transition hover:bg-green-800"
                            >
                              View Details
                            </button>
                            <button
  type="button"
  onClick={() => handleBusinessStatusChange(business)}
  disabled={updatingBusinessId === business.id}
  className={`ml-2 rounded-lg px-3 py-2 text-sm font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
    Number(business.is_active) === 1
      ? "bg-red-600 hover:bg-red-700"
      : "bg-green-700 hover:bg-green-800"
  }`}
>
  {updatingBusinessId === business.id
    ? "Updating..."
    : Number(business.is_active) === 1
      ? "Deactivate"
      : "Activate"}
</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Pagination */}
              {businessPagination.totalPages > 0 && (
                <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row">

                  <p className="text-sm text-slate-500">
                    Showing page {businessPagination.page} of{" "}
                    {businessPagination.totalPages} (
                    {businessPagination.total} businesses)
                  </p>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={
                        businessPage <= 1 || businessesLoading
                      }
                      onClick={() =>
                        setBusinessPage((page) => page - 1)
                      }
                      className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Previous
                    </button>

                    <button
                      type="button"
                      disabled={
                        businessPage >= businessPagination.totalPages ||
                        businessesLoading
                      }
                      onClick={() =>
                        setBusinessPage((page) => page + 1)
                      }
                      className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>


          ) : activeSection === "Support Tickets" ? (

  selectedSupportTicket ? (
    <div className="space-y-6">

      <button
        type="button"
        onClick={() => {
          setSelectedSupportTicket(null);
          setSupportTicketDetailsError("");
          setSupportReplyMessage("");
        }}
        className="text-sm font-medium text-green-700 hover:text-green-800"
      >
        ← Back to Support Tickets
      </button>

      {supportTicketDetailsLoading ? (
        <div className="rounded-xl border bg-white p-10 text-center text-slate-500">
          Loading ticket details...
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Ticket #{selectedSupportTicket.id}
                </p>

                <h2 className="mt-2 text-xl font-bold text-slate-800">
                  {selectedSupportTicket.subject}
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  {selectedSupportTicket.business_name} ·{" "}
                  {selectedSupportTicket.business_email}
                </p>
              </div>

              <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-700">
                {selectedSupportTicket.priority}
              </span>
            </div>

                        <div className="mt-6 border-t border-slate-100 pt-5">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Ticket Status
              </label>

              <select
                value={selectedSupportTicket.status}
                onChange={(e) =>
                  updateSupportTicketStatus(e.target.value)
                }
                disabled={supportStatusLoading}
                className="w-full max-w-xs rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-green-600 disabled:opacity-50"
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>

              {supportStatusLoading && (
                <p className="mt-2 text-xs text-slate-500">
                  Updating ticket status...
                </p>
              )}
            </div>

            {/* Assign support ticket to an administrator */}
            <div className="mt-6 border-t border-slate-100 pt-5">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Assigned Administrator
              </label>

              <select
                value={selectedSupportTicket.assigned_admin_id || ""}
                onChange={(e) => assignSupportTicket(e.target.value)}
                disabled={supportAssignmentLoading}
                className="w-full max-w-xs rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-green-600 disabled:opacity-50"
              >
                <option value="">Unassigned</option>

                {supportTicketAdmins.map((admin) => (
                  <option key={admin.id} value={admin.id}>
                    {admin.full_name} ({admin.role.replace("_", " ")})
                  </option>
                ))}
              </select>

              {supportAssignmentLoading && (
                <p className="mt-2 text-xs text-slate-500">
                  Updating assignment...
                </p>
              )}
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <h3 className="text-sm font-semibold text-slate-700">
                Original Description
              </h3>

              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                {selectedSupportTicket.description}
              </p>
            </div>
          </div>

          {supportTicketDetailsError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {supportTicketDetailsError}
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-800">
              Conversation
            </h3>

            <div className="mt-5 space-y-4">
              {selectedSupportTicket.replies?.length > 0 ? (
                selectedSupportTicket.replies.map((reply) => (
                  <div
                    key={reply.id}
                    className={`rounded-xl p-4 ${
                      reply.sender_type === "platform_admin"
                        ? "ml-4 bg-green-50 sm:ml-12"
                        : "mr-4 bg-slate-50 sm:mr-12"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-800">
                        {reply.sender_name}
                        <span className="ml-2 text-xs font-normal text-slate-500">
                          {reply.sender_type === "platform_admin"
                            ? "Lux Support"
                            : "Business"}
                        </span>
                      </p>

                      <span className="text-xs text-slate-500">
                        {reply.created_at
                          ? new Date(reply.created_at).toLocaleString()
                          : ""}
                      </span>
                    </div>

                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                      {reply.message}
                    </p>
                  </div>
                ))
              ) : (
                <p className="rounded-lg bg-slate-50 p-6 text-center text-sm text-slate-500">
                  No replies yet. Send the first response below.
                </p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-semibold text-slate-800">
              Reply to Business
            </h3>

            <textarea
              value={supportReplyMessage}
              onChange={(e) => setSupportReplyMessage(e.target.value)}
              rows={5}
              placeholder="Write your response to this business..."
              className="mt-4 w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
            />

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={sendSupportTicketReply}
                disabled={
                  supportReplyLoading ||
                  !supportReplyMessage.trim()
                }
                className="rounded-lg bg-green-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {supportReplyLoading ? "Sending..." : "Send Reply"}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  ) : (

            
            <div className="space-y-6">

              {/* Ticket Summary */}
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm font-medium text-slate-500">
          Total Support Tickets
        </p>
        <p className="mt-2 text-3xl font-bold text-slate-800">
          {supportTicketPagination.total}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Across all registered businesses
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm font-medium text-slate-500">
          Tickets on Current Page
        </p>
        <p className="mt-2 text-3xl font-bold text-green-700">
          {supportTickets.length}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Displayed in this page
        </p>
      </div>
    </div>

    {/* Search and Filters */}
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-slate-800">
          Support Ticket Management
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Monitor and manage support requests submitted by Lux businesses.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <input
          type="text"
          value={supportTicketSearch}
          onChange={(e) => {
            setSupportTicketSearch(e.target.value);
            setSupportTicketPage(1);
          }}
          placeholder="Search subject or business..."
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
        />

        <select
          value={supportTicketStatus}
          onChange={(e) => {
            setSupportTicketStatus(e.target.value);
            setSupportTicketPage(1);
          }}
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-green-600"
        >
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>

        <select
          value={supportTicketPriority}
          onChange={(e) => {
            setSupportTicketPriority(e.target.value);
            setSupportTicketPage(1);
          }}
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-green-600"
        >
          <option value="">All Priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="normal">Normal</option>
          <option value="low">Low</option>
        </select>
      </div>
    </div>

    {/* Support Tickets Table */}
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 px-5 py-4">
        <h3 className="font-semibold text-slate-800">
          Business Support Requests
        </h3>
      </div>

      {supportTicketsLoading ? (
        <div className="p-10 text-center text-sm text-slate-500">
          Loading support tickets...
        </div>
      ) : supportTicketsError ? (
        <div className="p-6 text-center text-sm text-red-600">
          {supportTicketsError}
        </div>
      ) : supportTickets.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500">
          No support tickets found.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Ticket
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Business
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Priority
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Status
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Replies
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Date Created
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200 bg-white">
              {supportTickets.map((ticket) => (
                <tr key={ticket.id} className="hover:bg-slate-50">
                  <td className="px-5 py-4">
  <button
    type="button"
    onClick={() => openSupportTicket(ticket.id)}
    className="text-left"
  >
    <p className="text-sm font-semibold text-green-700 hover:text-green-800 hover:underline">
      {ticket.subject}
    </p>

    <p className="mt-1 text-xs text-slate-500">
      Ticket #{ticket.id} · View conversation
    </p>
  </button>
</td>

                  <td className="px-5 py-4">
                    <p className="text-sm font-medium text-slate-800">
                      {ticket.business_name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {ticket.business_email || "No business email"}
                    </p>
                  </td>

                  <td className="whitespace-nowrap px-5 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                        ticket.priority === "urgent"
                          ? "bg-red-100 text-red-700"
                          : ticket.priority === "high"
                          ? "bg-orange-100 text-orange-700"
                          : ticket.priority === "normal"
                          ? "bg-blue-50 text-blue-700"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {ticket.priority}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-5 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        ticket.status === "open"
                          ? "bg-blue-50 text-blue-700"
                          : ticket.status === "in_progress"
                          ? "bg-yellow-50 text-yellow-700"
                          : ticket.status === "resolved"
                          ? "bg-green-50 text-green-700"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {ticket.status.replace("_", " ")}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-700">
                    {ticket.reply_count}
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                    {ticket.created_at
                      ? new Date(ticket.created_at).toLocaleDateString()
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {!supportTicketsLoading &&
        !supportTicketsError &&
        supportTicketPagination.totalPages > 0 && (
          <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              Page {supportTicketPagination.page} of{" "}
              {supportTicketPagination.totalPages} (
              {supportTicketPagination.total} tickets)
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={supportTicketPage <= 1}
                onClick={() =>
                  setSupportTicketPage((prev) => prev - 1)
                }
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <button
                type="button"
                disabled={
                  supportTicketPage >=
                  supportTicketPagination.totalPages
                }
                onClick={() =>
                  setSupportTicketPage((prev) => prev + 1)
                }
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
    </div>
  </div>
  )


          ) : activeSection === "Audit Logs" ? (
  <div className="space-y-6">
    {/* Page heading */}
    <div>
      <h2 className="text-2xl font-bold text-gray-900">
        Platform Audit Logs
      </h2>
      <p className="mt-1 text-sm text-gray-500">
        Track administrative actions performed on the platform.
      </p>
    </div>

    {/* Search and filters */}
    <div className="flex flex-col gap-3 sm:flex-row">
      <input
        type="text"
        value={auditLogSearch}
        onChange={(e) => {
          setAuditLogSearch(e.target.value);
          setAuditLogPage(1);
        }}
        placeholder="Search actions, descriptions or administrators..."
        className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-green-600 sm:flex-1"
      />

      <select
        value={auditLogAction}
        onChange={(e) => {
          setAuditLogAction(e.target.value);
          setAuditLogPage(1);
        }}
        className="rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-green-600"
      >
        <option value="">All actions</option>

<option value="TICKET_ASSIGNED">Ticket Assigned</option>
<option value="TICKET_STATUS_UPDATED">Ticket Status Updated</option>
<option value="TICKET_REPLY_SENT">Ticket Reply Sent</option>

<option value="BUSINESS_ACTIVATED">Business Activated</option>
<option value="BUSINESS_DEACTIVATED">Business Deactivated</option>
<option value="SUBSCRIPTION_PLAN_CHANGED">
  Subscription Plan Changed
</option>
      </select>
    </div>

    {/* Audit logs table */}
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      {auditLogsLoading ? (
        <div className="p-10 text-center text-sm text-gray-500">
          Loading audit logs...
        </div>
      ) : auditLogsError ? (
        <div className="p-6 text-center text-sm text-red-600">
          {auditLogsError}
        </div>
      ) : auditLogs.length === 0 ? (
        <div className="p-10 text-center text-sm text-gray-500">
          No audit logs found.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Date & Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Administrator
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Action
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Description
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  IP Address
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200 bg-white">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-600">
                    {log.created_at
                      ? new Date(log.created_at).toLocaleString()
                      : "—"}
                  </td>

                  <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-gray-900">
                    {log.admin_name || log.full_name || "System"}
                  </td>

                  <td className="whitespace-nowrap px-6 py-4">
                    <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                      {log.action || "—"}
                    </span>
                  </td>

                  <td className="max-w-md px-6 py-4 text-sm text-gray-600">
                    {log.description || "—"}
                  </td>

                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                    {log.ip_address || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {!auditLogsLoading &&
        !auditLogsError &&
        auditLogPagination.totalPages > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-200 px-6 py-4 sm:flex-row">
            <p className="text-sm text-gray-500">
              Page {auditLogPagination.page} of{" "}
              {auditLogPagination.totalPages} ·{" "}
              {auditLogPagination.total} records
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  setAuditLogPage((page) => Math.max(1, page - 1))
                }
                disabled={auditLogPage <= 1}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <button
                type="button"
                onClick={() =>
                  setAuditLogPage((page) =>
                    Math.min(auditLogPagination.totalPages, page + 1)
                  )
                }
                disabled={
                  auditLogPage >= auditLogPagination.totalPages
                }
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
    </div>
  </div>
) : activeSection === "Platform Users" ? (
            
            <div className="space-y-6">
              
              {/* Platform Users Summary */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm font-medium text-slate-500">
          Total Platform Users
        </p>
        <p className="mt-2 text-3xl font-bold text-slate-800">
          {platformUsersPagination.total}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Across all registered businesses
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm font-medium text-slate-500">
          Users on Current Page
        </p>
        <p className="mt-2 text-3xl font-bold text-green-700">
          {platformUsers.length}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Displayed in this page
        </p>
      </div>
    </div>

    {/* Search and Filters */}
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-slate-800">
          User Management
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          View and monitor employee accounts across Lux businesses.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <input
          type="text"
          value={platformUsersSearch}
          onChange={(e) => {
            setPlatformUsersSearch(e.target.value);
            setPlatformUsersPage(1);
          }}
          placeholder="Search name, username or business..."
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
        />

        <select
          value={platformUsersRole}
          onChange={(e) => {
            setPlatformUsersRole(e.target.value);
            setPlatformUsersPage(1);
          }}
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-green-600"
        >
          <option value="">All Roles</option>
          <option value="administrator">Administrator</option>
          <option value="cashier">Cashier</option>
          <option value="storekeeper">Storekeeper</option>
        </select>

        <select
          value={platformUsersStatus}
          onChange={(e) => {
            setPlatformUsersStatus(e.target.value);
            setPlatformUsersPage(1);
          }}
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-green-600"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>
    </div>

    {/* Users Table */}
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 px-5 py-4">
        <h3 className="font-semibold text-slate-800">
          Registered Business Users
        </h3>
      </div>

      {platformUsersLoading ? (
        <div className="p-10 text-center text-sm text-slate-500">
          Loading platform users...
        </div>
      ) : platformUsersError ? (
        <div className="p-6 text-center text-sm text-red-600">
          {platformUsersError}
        </div>
      ) : platformUsers.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500">
          No platform users found.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Employee
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Username
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Business
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Role
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Status
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Date Created
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200 bg-white">
              {platformUsers.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-5 py-4">
                    <p className="text-sm font-medium text-slate-800">
                      {user.full_name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {user.email || "No email"}
                    </p>
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-700">
                    {user.username}
                  </td>

                  <td className="px-5 py-4">
                    <p className="text-sm font-medium text-slate-800">
                      {user.business_name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {user.business_email || "No business email"}
                    </p>
                  </td>

                  <td className="whitespace-nowrap px-5 py-4">
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium capitalize text-blue-700">
                      {user.role}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-5 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        Number(user.is_active) === 1
                          ? "bg-green-50 text-green-700"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {Number(user.is_active) === 1
                        ? "Active"
                        : "Inactive"}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                    {user.created_at
                      ? new Date(user.created_at).toLocaleDateString()
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {!platformUsersLoading &&
        !platformUsersError &&
        platformUsersPagination.totalPages > 0 && (
          <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              Page {platformUsersPagination.page} of{" "}
              {platformUsersPagination.totalPages} (
              {platformUsersPagination.total} users)
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={platformUsersPage <= 1}
                onClick={() =>
                  setPlatformUsersPage((prev) => prev - 1)
                }
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <button
                type="button"
                disabled={
                  platformUsersPage >=
                  platformUsersPagination.totalPages
                }
                onClick={() =>
                  setPlatformUsersPage((prev) => prev + 1)
                }
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
    </div>
  </div>



          ) : activeSection === "Subscriptions" ? (

            /* ==========================================
               SUBSCRIPTIONS MANAGEMENT SECTION
            ========================================== */

            <div className="space-y-6">

              {/* Summary Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">

                {[
                  {
                    label: "Total Subscriptions",
                    value: subscriptionStats.total,
                    color: "text-slate-800",
                  },
                  {
                    label: "Active",
                    value: subscriptionStats.active,
                    color: "text-green-700",
                  },
                  {
                    label: "Trial",
                    value: subscriptionStats.trial,
                    color: "text-blue-700",
                  },
                  {
                    label: "Expired",
                    value: subscriptionStats.expired,
                    color: "text-red-700",
                  },
                  {
                    label: "Cancelled",
                    value: subscriptionStats.cancelled,
                    color: "text-orange-700",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <p className="text-sm text-slate-500">
                      {item.label}
                    </p>

                    <p className={`mt-2 text-3xl font-bold ${item.color}`}>
                      {item.value ?? 0}
                    </p>
                  </div>
                ))}

              </div>

              {/* Subscription Records */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

                <h2 className="text-xl font-bold text-slate-800">
                  Subscription Management
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Monitor business subscriptions, plans and billing periods.
                </p>

                {/* Search and Filters */}
                <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">

                  <input
                    type="text"
                    value={subscriptionSearch}
                    onChange={(e) => {
                      setSubscriptionSearch(e.target.value);
                      setSubscriptionPage(1);
                    }}
                    placeholder="Search business name, email or phone..."
                    className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                  />

                  <select
                    value={subscriptionStatus}
                    onChange={(e) => {
                      setSubscriptionStatus(e.target.value);
                      setSubscriptionPage(1);
                    }}
                    className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                  >
                    <option value="">All Subscription Statuses</option>
                    <option value="trial">Trial</option>
                    <option value="active">Active</option>
                    <option value="past_due">Past Due</option>
                    <option value="expired">Expired</option>
                    <option value="suspended">Suspended</option>
                    <option value="cancelled">Cancelled</option>
                  </select>

                  <select
                    value={subscriptionPlanId}
                    onChange={(e) => {
                      setSubscriptionPlanId(e.target.value);
                      setSubscriptionPage(1);
                    }}
                    className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                  >
                    <option value="">All Subscription Plans</option>

                    {subscriptionPlans.map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.plan_name}
                      </option>
                    ))}
                  </select>

                </div>

                {/* Error */}
                {subscriptionsError && (
                  <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {subscriptionsError}
                  </div>
                )}

                {/* Table */}
                <div className="mt-6 overflow-x-auto">

                  {subscriptionsLoading ? (
                    <p className="py-10 text-center text-sm text-slate-500">
                      Loading subscriptions...
                    </p>
                  ) : subscriptions.length === 0 ? (
                    <p className="py-10 text-center text-sm text-slate-500">
                      No subscriptions found.
                    </p>
                  ) : (
                    <table className="w-full min-w-[1100px] text-left text-sm">

                      <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-4">Business</th>
                          <th className="px-4 py-4">Plan</th>
                          <th className="px-4 py-4">Billing Cycle</th>
                          <th className="px-4 py-4">Status</th>
                          <th className="px-4 py-4">Start Date</th>
                          <th className="px-4 py-4">Period Ends</th>
                          <th className="px-4 py-4">Subscription Type</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">

                        {subscriptions.map((subscription) => (
                          <tr
                            key={subscription.id}
                            className="hover:bg-slate-50"
                          >

                            <td className="px-4 py-4">
                              <p className="font-semibold text-slate-800">
                                {subscription.business_name}
                              </p>

                              <p className="mt-1 text-xs text-slate-400">
                                {subscription.business_email || "No email"}
                              </p>
                            </td>

                            <td className="px-4 py-4">
                              <p className="font-medium text-slate-800">
                                {subscription.plan_name || "No plan"}
                              </p>

                              <p className="mt-1 text-xs text-slate-400">
                                {subscription.plan_code || "N/A"}
                              </p>
                            </td>

                            <td className="px-4 py-4 capitalize text-slate-600">
                              {subscription.billing_cycle || "N/A"}
                            </td>

                            <td className="px-4 py-4">
                              <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                                subscription.status === "active"
                                  ? "bg-green-50 text-green-700"
                                  : subscription.status === "trial"
                                  ? "bg-blue-50 text-blue-700"
                                  : subscription.status === "past_due"
                                  ? "bg-yellow-50 text-yellow-700"
                                  : "bg-red-50 text-red-700"
                              }`}>
                                {subscription.status?.replace("_", " ") || "Unknown"}
                              </span>
                            </td>

                            <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                              {subscription.start_date
                                ? new Date(subscription.start_date).toLocaleDateString()
                                : "N/A"}
                            </td>

                            <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                              {subscription.current_period_end
                                ? new Date(subscription.current_period_end).toLocaleDateString()
                                : "N/A"}
                            </td>

                            <td className="px-4 py-4">
                              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                Number(subscription.is_permanent) === 1
                                  ? "bg-purple-50 text-purple-700"
                                  : "bg-slate-100 text-slate-700"
                              }`}>
                                {Number(subscription.is_permanent) === 1
                                  ? "Permanent"
                                  : "Standard"}
                              </span>
                            </td>

                          </tr>
                        ))}

                      </tbody>
                    </table>
                  )}

                </div>

                {/* Pagination */}
                {subscriptionPagination.totalPages > 0 && (
                  <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row">

                    <p className="text-sm text-slate-500">
                      Showing page {subscriptionPagination.page} of{" "}
                      {subscriptionPagination.totalPages} (
                      {subscriptionPagination.total} subscriptions)
                    </p>

                    <div className="flex items-center gap-2">

                      <button
                        type="button"
                        disabled={
                          subscriptionPage <= 1 || subscriptionsLoading
                        }
                        onClick={() =>
                          setSubscriptionPage((page) => page - 1)
                        }
                        className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Previous
                      </button>

                      <button
                        type="button"
                        disabled={
                          subscriptionPage >= subscriptionPagination.totalPages ||
                          subscriptionsLoading
                        }
                        onClick={() =>
                          setSubscriptionPage((page) => page + 1)
                        }
                        className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Next
                      </button>

                    </div>
                  </div>
                )}

              </div>
            </div>

          ) : activeSection === "Business Details" ? (

            /* ==========================================
               BUSINESS DETAILS SECTION
            ========================================== */

            <div className="space-y-6">

              {/* Page Heading */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">
                    Business Details
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    View business information, subscription and payment records.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActiveSection("Businesses");
                    setSelectedBusinessId(null);
                    setBusinessDetails(null);
                    setBusinessDetailsError("");
                  }}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Back to Businesses
                </button>
              </div>

              {/* Loading State */}
              {businessDetailsLoading && (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
                  <p className="text-sm text-slate-500">
                    Loading business details...
                  </p>
                </div>
              )}

              {/* Error State */}
              {businessDetailsError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {businessDetailsError}
                </div>
              )}

              {/* Business Information */}
              {businessDetails && (
                <>

                  {/* Business Profile Card */}
                  <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

                    <h3 className="mb-6 text-lg font-semibold text-slate-900">
                      Business Profile
                    </h3>

                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

                      <div>
                        <p className="text-sm text-slate-500">
                          Business Name
                        </p>
                        <p className="font-medium text-slate-900">
                          {businessDetails.business.business_name}
                        </p>
                      </div>

                      <div>
                        <p className="text-sm text-slate-500">
                          Business Email
                        </p>
                        <p className="font-medium text-slate-900">
                          {businessDetails.business.email || "Not provided"}
                        </p>
                      </div>

                      <div>
                        <p className="text-sm text-slate-500">
                          Phone Number
                        </p>
                        <p className="font-medium text-slate-900">
                          {businessDetails.business.phone || "Not provided"}
                        </p>
                      </div>

                      <div>
                        <p className="text-sm text-slate-500">
                          Business Address
                        </p>
                        <p className="font-medium text-slate-900">
                          {businessDetails.business.address || "Not provided"}
                        </p>
                      </div>

                      <div>
                        <p className="text-sm text-slate-500">
                          Currency
                        </p>
                        <p className="font-medium text-slate-900">
                          {businessDetails.business.currency || "KES"}
                        </p>
                      </div>

                      <div>
                        <p className="text-sm text-slate-500">
                          Account Status
                        </p>

                        <span
                          className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                            Number(businessDetails.business.is_active) === 1
                              ? "bg-green-50 text-green-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {Number(businessDetails.business.is_active) === 1
                            ? "Active"
                            : "Inactive"}
                        </span>
                      </div>

                      <div>
                        <p className="text-sm text-slate-500">
                          Subscription Status
                        </p>
                        <p className="font-medium capitalize text-slate-900">
                          {businessDetails.subscription?.status ||
                            businessDetails.business.subscription_status ||
                            "No subscription"}
                        </p>
                      </div>

                      <div>
                        <p className="text-sm text-slate-500">
                          Registration Date
                        </p>
                        <p className="font-medium text-slate-900">
                          {businessDetails.business.created_at
                            ? new Date(
                                businessDetails.business.created_at
                              ).toLocaleDateString()
                            : "Not available"}
                        </p>
                      </div>

                    </div>
                  </div>

                  {/* Subscription Details Card */}
                  <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

                    <h3 className="mb-6 text-lg font-semibold text-slate-900">
                      Subscription Details
                    </h3>

                    {/* Change Subscription Plan */}
<div className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-5">
  <h4 className="font-semibold text-slate-800">
    Change Subscription Plan
  </h4>

  <p className="mt-1 text-sm text-slate-500">
    Select a new plan. Changes take effect immediately.
  </p>

  <div className="mt-4 flex flex-col gap-3 sm:flex-row">
    <select
      value={selectedPlanId}
      onChange={(e) => setSelectedPlanId(e.target.value)}
      disabled={updatingSubscriptionPlan}
      className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100 disabled:opacity-50"
    >
      <option value="">Select a subscription plan</option>

      {subscriptionPlans
        .filter((plan) => Number(plan.is_active) === 1)
        .map((plan) => (
          <option key={plan.id} value={plan.id}>
            {plan.plan_name} - {plan.currency || "KES"}{" "}
            {Number(plan.monthly_price || 0).toLocaleString()}/month
          </option>
        ))}
    </select>

    <button
      type="button"
      onClick={handleSubscriptionPlanChange}
      disabled={!selectedPlanId || updatingSubscriptionPlan}
      className="rounded-lg bg-green-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {updatingSubscriptionPlan ? "Updating..." : "Change Plan"}
    </button>
  </div>
</div>

                    {businessDetails.subscription ? (
                      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">

                        <div>
                          <p className="text-sm text-slate-500">
                            Subscription Plan
                          </p>
                          <p className="font-semibold text-slate-900">
                            {businessDetails.subscription.plan_name ||
                              "Not assigned"}
                          </p>
                        </div>

                        <div>
                          <p className="text-sm text-slate-500">
                            Plan Code
                          </p>
                          <p className="font-medium text-slate-900">
                            {businessDetails.subscription.plan_code || "N/A"}
                          </p>
                        </div>

                        <div>
                          <p className="text-sm text-slate-500">
                            Billing Cycle
                          </p>
                          <p className="font-medium capitalize text-slate-900">
                            {businessDetails.subscription.billing_cycle || "N/A"}
                          </p>
                        </div>

                        <div>
                          <p className="text-sm text-slate-500">
                            Monthly Price
                          </p>
                          <p className="font-medium text-slate-900">
                            {businessDetails.subscription.plan_currency || "KES"}{" "}
                            {Number(
                              businessDetails.subscription.monthly_price || 0
                            ).toLocaleString()}
                          </p>
                        </div>

                        <div>
                          <p className="text-sm text-slate-500">
                            Annual Price
                          </p>
                          <p className="font-medium text-slate-900">
                            {businessDetails.subscription.plan_currency || "KES"}{" "}
                            {Number(
                              businessDetails.subscription.annual_price || 0
                            ).toLocaleString()}
                          </p>
                        </div>

                        <div>
                          <p className="text-sm text-slate-500">
                            Maximum Employees
                          </p>
                          <p className="font-medium text-slate-900">
                            {businessDetails.subscription.max_employees == null
                              ? "Unlimited"
                              : businessDetails.subscription.max_employees}
                          </p>
                        </div>

                        <div>
                          <p className="text-sm text-slate-500">
                            Subscription Start
                          </p>
                          <p className="font-medium text-slate-900">
                            {businessDetails.subscription.start_date
                              ? new Date(
                                  businessDetails.subscription.start_date
                                ).toLocaleDateString()
                              : "Not available"}
                          </p>
                        </div>

                        <div>
                          <p className="text-sm text-slate-500">
                            Trial Expiry
                          </p>
                          <p className="font-medium text-slate-900">
                            {businessDetails.subscription.trial_ends_at
                              ? new Date(
                                  businessDetails.subscription.trial_ends_at
                                ).toLocaleDateString()
                              : "N/A"}
                          </p>
                        </div>

                        <div>
                          <p className="text-sm text-slate-500">
                            Current Period Ends
                          </p>
                          <p className="font-medium text-slate-900">
                            {businessDetails.subscription.current_period_end
                              ? new Date(
                                  businessDetails.subscription.current_period_end
                                ).toLocaleDateString()
                              : "N/A"}
                          </p>
                        </div>

                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">
                        No subscription record found for this business.
                      </p>
                    )}
                  </div>


                  {/* Subscription Payment History Card */}
                  <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

                    <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                      <div>
                        <h3 className="text-lg font-semibold text-slate-900">
                          Subscription Payment History
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                          View completed and pending subscription payments.
                        </p>
                      </div>

                      <div className="text-sm text-slate-600">
                        Total Paid:{" "}
                        <span className="font-bold text-green-700">
                          {businessDetails.subscription?.plan_currency ||
                            businessDetails.business.currency ||
                            "KES"}{" "}
                          {Number(
                            businessDetails.payments?.totalPaid || 0
                          ).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {!businessDetails.payments?.history?.length ? (
                      <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-10 text-center">
                        <p className="font-medium text-slate-700">
                          No subscription payments found.
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          Payment records will appear here when available.
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[850px] text-left text-sm">

                          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                            <tr>
                              <th className="px-4 py-4">Date</th>
                              <th className="px-4 py-4">Reference</th>
                              <th className="px-4 py-4">Payment Method</th>
                              <th className="px-4 py-4">Phone Number</th>
                              <th className="px-4 py-4">M-Pesa Receipt</th>
                              <th className="px-4 py-4">Amount</th>
                              <th className="px-4 py-4">Status</th>
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-slate-100">
                            {businessDetails.payments.history.map((payment) => (
                              <tr
                                key={payment.id}
                                className="hover:bg-slate-50"
                              >
                                <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                                  {payment.paid_at || payment.created_at
                                    ? new Date(
                                        payment.paid_at || payment.created_at
                                      ).toLocaleDateString()
                                    : "N/A"}
                                </td>

                                <td className="px-4 py-4 text-slate-600">
                                  {payment.payment_reference || "N/A"}
                                </td>

                                <td className="px-4 py-4 capitalize text-slate-600">
                                  {payment.payment_method || "N/A"}
                                </td>

                                <td className="px-4 py-4 text-slate-600">
                                  {payment.phone_number || "N/A"}
                                </td>

                                <td className="px-4 py-4 text-slate-600">
                                  {payment.mpesa_receipt_number || "N/A"}
                                </td>

                                <td className="whitespace-nowrap px-4 py-4 font-semibold text-slate-800">
                                  {payment.currency || "KES"}{" "}
                                  {Number(payment.amount || 0).toLocaleString()}
                                </td>

                                <td className="px-4 py-4">
                                  <span
                                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                                      payment.status === "completed"
                                        ? "bg-green-50 text-green-700"
                                        : payment.status === "pending"
                                          ? "bg-yellow-50 text-yellow-700"
                                          : "bg-red-50 text-red-700"
                                    }`}
                                  >
                                    {payment.status || "Unknown"}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>

                        </table>
                      </div>
                    )}

                    <p className="mt-4 text-xs text-slate-400">
                      Showing the latest {businessDetails.payments?.history?.length || 0} payment records.
                    </p>
                  </div>


                </>
              )}
            </div>

          ) : null}
        </div>
      </main>
    </div>
  );
}

export default PlatformAdminDashboard;
