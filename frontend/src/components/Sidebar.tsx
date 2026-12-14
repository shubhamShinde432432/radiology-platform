import { 
  LayoutDashboard, 
  Users, 
  FileText, 
  CreditCard, 
  Activity, 
  UserCog, 
  Building2,
  AlertTriangle
} from 'lucide-react';
import type { AuthUser } from "../api/auth";
import type { PageKey } from "../types";

interface SidebarProps {
  user?: AuthUser | null;
  current: PageKey;
  onNavigate: (page: PageKey) => void;
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ user, current, onNavigate, isOpen, onClose }: SidebarProps) {
  const role = user?.role?.toUpperCase();
  const isAdmin = role === "ADMIN";
  const isRadiologist = role === "RADIOLOGIST";
  const isCentre = role === "DIAGNOSTIC_CENTRE";

  const sidebarStyle: React.CSSProperties = {
    width: '220px', 
    backgroundColor: '#111827', 
    color: 'white',
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    position: 'fixed',
    left: 0,
    top: 0,
    borderRight: '1px solid #1f2937',
    zIndex: 1000,
    transform: isOpen ? 'translateX(0)' : 'translateX(-100%)',
    transition: 'transform 0.3s ease-in-out'
  };

  const logoAreaStyle: React.CSSProperties = {
    padding: '16px 12px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    borderBottom: '1px solid #1f2937'
  };

  const getLinkStyle = (page: PageKey): React.CSSProperties => ({
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    width: '100%',
    padding: '14px 20px', 
    backgroundColor: current === page ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
    borderLeft: current === page ? '4px solid #3b82f6' : '4px solid transparent',
    color: current === page ? '#ffffff' : '#9ca3af',
    borderTop: 'none',
    borderRight: 'none',
    borderBottom: 'none',
    cursor: 'pointer',
    textAlign: 'left',
    fontSize: '14px',
    transition: 'all 0.2s'
  });

  const emergencyStyle = {
    ...getLinkStyle("emergency"),
    color: current === "emergency" ? '#fca5a5' : '#f87171',
    borderLeft: current === "emergency" ? '4px solid #f87171' : '4px solid transparent',
  };

  return (
    <aside className="sidebar" style={sidebarStyle}>
      <div style={logoAreaStyle}>
        <img 
          src="/logo.png" 
          alt="RADVIEW TELEREPORTING" 
          style={{ width: '100%', maxWidth: '180px', height: 'auto', objectFit: 'contain' }} 
        />
      </div>

      <nav style={{ flex: 1, paddingTop: '12px', overflowY: 'auto' }}>
        {isAdmin && (
          <>
            <button style={getLinkStyle("dashboard")} onClick={() => onNavigate("dashboard")}>
              <LayoutDashboard size={18} /> Dashboard
            </button>
            <button style={getLinkStyle("patients")} onClick={() => onNavigate("patients")}>
              <Users size={18} /> Patients
            </button>
            <button style={getLinkStyle("studies")} onClick={() => onNavigate("studies")}>
              <Activity size={18} /> Studies
            </button>
            <button style={getLinkStyle("radiologists")} onClick={() => onNavigate("radiologists")}>
              <UserCog size={18} /> Radiologists
            </button>
            <button style={getLinkStyle("centres")} onClick={() => onNavigate("centres")}>
              <Building2 size={18} /> Diagnostic Centres
            </button>
            <button style={getLinkStyle("users")} onClick={() => onNavigate("users")}>
              <Users size={18} /> Users
            </button>
            <button style={getLinkStyle("billing")} onClick={() => onNavigate("billing")}>
              <CreditCard size={18} /> Billing
            </button>
          </>
        )}

        {isRadiologist && (
          <button style={getLinkStyle("worklist")} onClick={() => onNavigate("worklist")}>
            <Activity size={18} /> My Worklist
          </button>
        )}

        {isCentre && (
          <button style={getLinkStyle("patients")} onClick={() => onNavigate("patients")}>
            <Users size={18} /> Patients
          </button>
        )}

        {/* EMERGENCY LINK FOR ALL ROLES */}
        <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #1f2937' }}>
          <button style={emergencyStyle} onClick={() => onNavigate("emergency")}>
            <AlertTriangle size={18} /> Emergency Alerts
          </button>
        </div>
      </nav>

      <div style={{ padding: '16px 20px', borderTop: '1px solid #1f2937' }}>
        <p style={{ fontSize: '13px', fontWeight: 'bold', margin: 0, color: 'white' }}>
          {user?.full_name || user?.username || (isAdmin ? 'System Admin' : 'User')}
        </p>
        <p style={{ fontSize: '11px', color: '#9ca3af', margin: '4px 0 0 0' }}>
          {user?.role || 'UNKNOWN'}
        </p>
      </div>
    </aside>
  );
}