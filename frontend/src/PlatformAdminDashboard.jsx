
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

  // ==================================================
  // BUSINESS DETAILS STATE
  // ==================================================

  const [selectedBusinessId, setSelectedBusinessId] = useState(null);

  const [businessDetails, setBusinessDetails] = useState(null);
  const [businessDetailsLoading, setBusinessDetailsLoading] =
    useState(false);
  const [businessDetailsError, setBusinessDetailsError] = useState("");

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
  }, [selectedBusinessId, token]);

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
          {menuItems.map((item, index) => {
            const Icon = item.icon;

            const isActive =
              activeSection === item.label ||
              (item.label === "Businesses" &&
                activeSection === "Business Details");

            return (
              <button
                key={item.label}
                type="button"
                disabled={index > 1}
                onClick={() => setActiveSection(item.label)}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                  isActive
                    ? "bg-green-700 text-white"
                    : index > 1
                    ? "cursor-not-allowed text-slate-500"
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
