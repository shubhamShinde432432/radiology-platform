import { useEffect, useState } from "react";
import LoginPage from "./pages/LoginPage";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import { Menu } from "lucide-react";

import DashboardPage from "./pages/DashboardPage";
import PatientsPage from "./pages/PatientsPage";
import StudiesPage from "./pages/StudiesPage";
import WorklistPage from "./pages/WorklistPage";
import ReportsPage from "./pages/ReportsPage";
import RadiologistsPage from "./pages/RadiologistsPage";
import DiagnosticCentresPage from "./pages/DiagnosticCentresPage";
import UsersPage from "./pages/UsersPage";
import BillingPage from "./pages/BillingPage";
import EmergencyPage from "./pages/EmergencyPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import ConsentPage from "./pages/ConsentPage";
import { clearAuth, getStoredUser, getToken, apiRequest } from "./api/client";
import { fetchMe, type AuthUser } from "./api/auth";
import type { PageKey } from "./types";

import "./App.css";

const PAGE_TITLES: Record<PageKey, string> = {
  dashboard: "Dashboard",
  patients: "Patients",
  studies: "Studies",
  worklist: "My Worklist",
  reports: "Reports",
  radiologists: "Radiologists",
  centres: "Diagnostic Centres",
  users: "Users",
  billing: "Billing",
  emergency: "Emergency Alerts",
};

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [page, setPage] = useState<PageKey>("dashboard");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [consentAgreed, setConsentAgreed] = useState(true);

  const pathname = window.location.pathname;

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setChecking(false);
      return;
    }

    const cached = getStoredUser() as AuthUser | null;
    if (cached) {
      setUser(cached);
      if (cached.role && cached.role.toUpperCase() === "RADIOLOGIST") {
        setPage("worklist");
        setIsSidebarOpen(true);
      } else if (cached.role && cached.role.toUpperCase() === "DIAGNOSTIC_CENTRE") {
        setPage("patients");
        setIsSidebarOpen(false);
      } else {
        setIsSidebarOpen(true);
      }
    }

    fetchMe()
      .then((u) => {
        setUser(u);
        if (u.role && u.role.toUpperCase() === "RADIOLOGIST") {
          setPage("worklist");
          setIsSidebarOpen(true);
        } else if (u.role && u.role.toUpperCase() === "DIAGNOSTIC_CENTRE") {
          setPage("patients");
          setIsSidebarOpen(false);
        } else {
          setIsSidebarOpen(true);
        }
      })
      .catch(() => {
        clearAuth();
        setUser(null);
      })
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    if (!user) {
      setConsentChecked(false);
      return;
    }
    if (user.role?.toUpperCase() !== "DIAGNOSTIC_CENTRE") {
      setConsentChecked(true);
      setConsentAgreed(true);
      return;
    }
    apiRequest<{ agreed: boolean }>("/api/consent/status")
      .then((res) => setConsentAgreed(res.agreed))
      .catch(() => setConsentAgreed(false))
      .finally(() => setConsentChecked(true));
  }, [user]);

  function handleLoggedIn() {
    const cached = getStoredUser() as AuthUser | null;
    if (cached) {
      setUser(cached);
      if (cached.role && cached.role.toUpperCase() === "RADIOLOGIST") {
        setPage("worklist");
        setIsSidebarOpen(true);
      } else if (cached.role && cached.role.toUpperCase() === "DIAGNOSTIC_CENTRE") {
        setPage("patients");
        setIsSidebarOpen(false);
      } else {
        setPage("dashboard");
        setIsSidebarOpen(true);
      }
    }
  }

  function handleLogout() {
    clearAuth();
    setUser(null);
  }

  // Public password reset routes (before auth gate)
  if (pathname === "/forgot-password") {
    return <ForgotPasswordPage onBack={() => { window.location.href = "/"; }} />;
  }
  if (pathname === "/reset-password") {
    return <ResetPasswordPage onDone={() => { window.location.href = "/"; }} />;
  }

  if (checking) {
    return (
      <div className="center" style={{ minHeight: "100vh" }}>
        <div className="text-muted">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage onLoggedIn={handleLoggedIn} />;
  }

  // Consent gate for Diagnostic Centre
  if (user.role?.toUpperCase() === "DIAGNOSTIC_CENTRE") {
    if (!consentChecked) {
      return (
        <div className="center" style={{ minHeight: "100vh" }}>
          <div className="text-muted">Checking consent...</div>
        </div>
      );
    }
    if (!consentAgreed) {
      return <ConsentPage onAccepted={() => setConsentAgreed(true)} />;
    }
  }

  const isAdmin = user.role?.toUpperCase() === "ADMIN";
  const isRadiologist = user.role?.toUpperCase() === "RADIOLOGIST";

  return (
    <div className="app-shell" style={{ display: 'flex', position: 'relative' }}>
      
      <Sidebar 
        user={user} 
        current={page} 
        onNavigate={setPage} 
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)}
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 999 }}
        />
      )}
      
      <div 
        className="main" 
        style={{ 
          marginLeft: (isSidebarOpen && (isAdmin || isRadiologist)) ? '220px' : '0px', 
          width: (isSidebarOpen && (isAdmin || isRadiologist)) ? 'calc(100% - 220px)' : '100%', 
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: '#f3f4f6',
          transition: 'margin-left 0.3s ease'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid #e5e7eb', backgroundColor: 'white' }}>
          <button 
            onClick={() => setIsSidebarOpen(true)}
            style={{ background: 'none', border: 'none', padding: '16px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <Menu size={24} color="#374151" />
          </button>
          <div style={{ flex: 1 }}>
            <Topbar title={PAGE_TITLES[page]} onLogout={handleLogout} />
          </div>
        </div>
        
        <div style={{ flex: 1, width: '100%', overflowX: 'auto' }}>
          {page === "dashboard" && isAdmin && <DashboardPage />}
          {page === "patients" && <PatientsPage />}
          {page === "studies" && isAdmin && <StudiesPage />}
          {page === "worklist" && isRadiologist && <WorklistPage />}
          {page === "emergency" && <EmergencyPage />}
          {isAdmin && (
            <>
              {page === "reports" && <ReportsPage />}
              {page === "radiologists" && <RadiologistsPage />}
              {page === "centres" && <DiagnosticCentresPage />}
              {page === "users" && <UsersPage />}
              {page === "billing" && <BillingPage />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}