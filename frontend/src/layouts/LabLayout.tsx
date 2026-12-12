import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  Archive,
  Atom,
  Bot,
  Database,
  FlaskConical,
  LogOut,
  Menu,
  Settings,
  Shield,
  Terminal,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { MedicalDisclaimerBanner } from '../components/MedicalDisclaimerBanner';

const NAV_ITEMS = [
  { to: '/app/command-center', label: 'Command Center', icon: Atom },
  { to: '/app/research-lab', label: 'Research Lab', icon: FlaskConical },
  { to: '/app/evidence-vault', label: 'Evidence Vault', icon: Database },
  { to: '/app/knowledge-archive', label: 'Knowledge Archive', icon: Archive },
  { to: '/app/agent-control', label: 'Agent Control', icon: Bot },
  { to: '/app/security-center', label: 'Security Center', icon: Shield },
  { to: '/app/settings', label: 'Lab Settings', icon: Settings },
];

export const LabLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all ${
      isActive
        ? 'border border-[#A8D96C]/45 bg-[#19352F] text-[#A8D96C] shadow-[0_0_16px_rgba(168,217,108,0.12)]'
        : 'border border-transparent text-[#D8D2B5]/80 hover:border-[#53D4DE]/20 hover:bg-[#162426] hover:text-[#EAE6D3]'
    }`;

  return (
    <div className="min-h-screen lab-blueprint-bg flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="no-print lg:hidden flex items-center justify-between border-b border-[#53D4DE]/20 bg-[#101819]/95 px-4 py-3 sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-[#19352F] border border-[#A8D96C]/50 flex items-center justify-center">
            <Atom className="h-5 w-5 text-[#A8D96C]" />
          </div>
          <div>
            <p className="heading-condensed text-lg font-bold tracking-wider text-[#EAE6D3]">MEDISCOPE AI</p>
            <p className="font-mono text-[10px] text-[#53D4DE]">SCIENCE KINGDOM</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg border border-[#53D4DE]/30 p-2 text-[#EAE6D3]"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-30 w-68 lg:w-64 shrink-0 border-r border-[#53D4DE]/20 bg-[#0E1617]/95 backdrop-blur-md flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="hidden lg:flex items-center gap-3 px-5 py-5 border-b border-[#53D4DE]/15">
          <div className="h-10 w-10 rounded-xl bg-[#19352F] border border-[#A8D96C]/50 flex items-center justify-center shadow-[0_0_18px_rgba(168,217,108,0.2)]">
            <Atom className="h-6 w-6 text-[#A8D96C]" />
          </div>
          <div>
            <h1 className="heading-condensed text-xl font-extrabold tracking-wider text-[#EAE6D3]">MEDISCOPE AI</h1>
            <p className="font-mono text-[10px] uppercase tracking-widest text-[#53D4DE]">Science Kingdom Lab</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-4 overflow-y-auto" aria-label="Primary Laboratory Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          {user?.role === 'ADMIN' && (
            <div className="pt-3 mt-3 border-t border-[#53D4DE]/15">
              <p className="px-3 pb-1.5 font-mono text-[10px] uppercase tracking-wider text-[#E8A64D]">
                Operations
              </p>
              <NavLink
                to="/app/science-console"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
              >
                <Terminal className="h-4 w-4 shrink-0 text-[#E8A64D]" />
                <span>Science Console</span>
              </NavLink>
            </div>
          )}
        </nav>

        <div className="border-t border-[#53D4DE]/15 p-4 space-y-3">
          <div className="rounded-lg border border-[#53D4DE]/20 bg-[#101819] p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#EAE6D3]">{user?.displayName || 'Researcher'}</p>
                <p className="truncate font-mono text-[11px] text-[#53D4DE]">{user?.email}</p>
              </div>
              <Activity className="h-4 w-4 shrink-0 text-[#A8D96C]" />
            </div>
            <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[#D8D2B5]/70">
              <span>ROLE: {user?.role || 'RESEARCHER'}</span>
              <span>{user?.emailVerified ? 'VERIFIED' : 'PENDING VERIFY'}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-[#D8D2B5]/25 bg-transparent px-3 py-2 text-xs font-medium text-[#D8D2B5] hover:border-[#E8A64D]/60 hover:text-[#E8A64D] transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            End Lab Session
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 flex flex-col">
        <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          <Outlet />
        </div>
        <footer className="no-print px-4 sm:px-6 lg:px-8 pb-6 max-w-7xl w-full mx-auto">
          <MedicalDisclaimerBanner compact />
        </footer>
      </main>
    </div>
  );
};
