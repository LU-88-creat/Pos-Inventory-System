
import { useState } from "react";
import Dashboard from "./Dashboard";
import Login from "./Login";
import SignUp from "./SignUp";
import PlanSelection from "./PlanSelection";
import PlatformAdminLogin from "./PlatformAdminLogin";
import PlatformAdminDashboard from "./PlatformAdminDashboard";
import "./App.css";

function readSession(key) {
  const saved = sessionStorage.getItem(key);

  try {
    return saved ? JSON.parse(saved) : null;
  } catch {
    sessionStorage.removeItem(key);
    return null;
  }
}

function App() {
  const [auth, setAuth] = useState(() =>
    readSession("retailflow_auth")
  );

  const [adminAuth, setAdminAuth] = useState(() =>
    readSession("lux_platform_admin_auth")
  );

  const [page, setPage] = useState(() =>
    window.location.pathname === "/platform-admin"
      ? "platform-admin"
      : "login"
  );

  const [registrationData, setRegistrationData] = useState(null);

  // Business authentication
  function handleLogin(data) {
    sessionStorage.setItem(
      "retailflow_auth",
      JSON.stringify(data)
    );

    setAuth(data);
  }

  function handleLogout() {
    sessionStorage.removeItem("retailflow_auth");
    setAuth(null);
    setPage("login");
  }

  // Platform administrator authentication
  function handlePlatformAdminLogin(data) {
    sessionStorage.setItem(
      "lux_platform_admin_auth",
      JSON.stringify(data)
    );

    setAdminAuth(data);
  }

  function handlePlatformAdminLogout() {
    sessionStorage.removeItem("lux_platform_admin_auth");
    setAdminAuth(null);
    setPage("platform-admin");
  }

  function showPlatformAdminLogin() {
    setPage("platform-admin");
    window.history.pushState({}, "", "/platform-admin");
  }

  function showBusinessLogin() {
    setPage("login");
    window.history.pushState({}, "", "/");
  }

  // Registration
  function handleRegistrationComplete(data) {
    setRegistrationData(data);
    setPage("plans");
  }

  function handlePlanSelected() {
    setRegistrationData(null);
    setPage("login");
  }

  // Platform administrator portal
  if (page === "platform-admin" || adminAuth?.token) {
    if (adminAuth?.token && adminAuth?.admin) {
      return (
        <PlatformAdminDashboard
          admin={adminAuth.admin}
          token={adminAuth.token}
          onLogout={handlePlatformAdminLogout}
        />
      );
    }

    return (
      <PlatformAdminLogin
        onLogin={handlePlatformAdminLogin}
        onShowBusinessLogin={showBusinessLogin}
      />
    );
  }

  // Business dashboard
  if (auth?.token && auth?.user) {
    return (
      <Dashboard
        user={auth.user}
        token={auth.token}
        onLogout={handleLogout}
      />
    );
  }

  // Business registration
  if (page === "signup") {
    return (
      <SignUp
        onRegistrationComplete={handleRegistrationComplete}
        onShowLogin={showBusinessLogin}
      />
    );
  }

  // Subscription plan selection
  if (page === "plans" && registrationData?.registrationToken) {
    return (
      <PlanSelection
        registrationToken={registrationData.registrationToken}
        onPlanSelected={handlePlanSelected}
        onBack={() => setPage("signup")}
      />
    );
  }

  // Business login
  return (
    <Login
      onLogin={handleLogin}
      onShowSignUp={() => setPage("signup")}
      onShowPlatformAdmin={showPlatformAdminLogin}
    />
  );
}

export default App;
