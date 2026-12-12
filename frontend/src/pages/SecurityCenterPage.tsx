import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, KeyRound, LogOut, Shield, Trash2 } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { useAuth } from '../contexts/AuthContext';
import { AuditEvent, SessionInfo } from '../types';

export const SecurityCenterPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [confirmEmail, setConfirmEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadSecurity = async () => {
    try {
      const [sessData, evtData] = await Promise.all([
        apiClient.getSessions(),
        apiClient.getAuditEvents(),
      ]);
      setSessions(sessData);
      setEvents(evtData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load security center.');
    }
  };

  useEffect(() => {
    void loadSecurity();
  }, []);

  const handleRevokeOthers = async () => {
    setError(null);
    try {
      const res = await apiClient.revokeOtherSessions();
      setMessage(`Revoked ${res.revokedCount} other active session(s).`);
      await loadSecurity();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to revoke sessions.');
    }
  };

  const handleExport = async () => {
    try {
      const data = await apiClient.exportUserData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `mediscope-export-${Date.now()}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setMessage('User research data exported as JSON.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export user data.');
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!window.confirm('Permanently delete your account and all investigations? This cannot be undone.')) return;
    try {
      await apiClient.deleteAccount(confirmEmail.trim());
      await logout();
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Account deletion failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-xs uppercase tracking-widest text-[#53D4DE]">
          ZERO-TRUST ACCOUNT GOVERNANCE
        </p>
        <h1 className="heading-condensed text-3xl font-extrabold uppercase text-[#EAE6D3]">
          Security Center
        </h1>
      </div>

      {message && (
        <div className="rounded-lg border border-[#A8D96C]/50 bg-[#A8D96C]/15 p-3 text-xs text-[#BCE884]">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-400/50 bg-red-500/10 p-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {/* Active Sessions */}
      <section className="lab-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-[#A8D96C]" />
            <h2 className="heading-condensed text-xl font-bold uppercase text-[#EAE6D3]">
              Active Lab Sessions ({sessions.length})
            </h2>
          </div>
          <button type="button" onClick={() => void handleRevokeOthers()} className="btn-amber text-xs py-2">
            <LogOut className="h-3.5 w-3.5" />
            Log Out Other Sessions
          </button>
        </div>

        <div className="space-y-2">
          {sessions.map((s) => (
            <div
              key={s.id}
              className="rounded-lg border border-[#53D4DE]/20 bg-[#0D1415] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="space-y-0.5 min-w-0">
                <p className="text-xs font-medium text-[#EAE6D3] truncate">{s.userAgent || 'Browser Session'}</p>
                <p className="font-mono text-[11px] text-[#D8D2B5]/65">
                  IP: {s.ipAddress} · Last Active: {new Date(s.lastActiveAt).toLocaleString()}
                </p>
              </div>
              {s.current && (
                <span className="rounded-full border border-[#A8D96C]/60 bg-[#A8D96C]/15 px-2.5 py-0.5 font-mono text-[10px] text-[#A8D96C] shrink-0">
                  CURRENT SESSION
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Privacy & Data Export */}
      <section className="lab-panel p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-[#53D4DE]" />
          <h2 className="heading-condensed text-xl font-bold uppercase text-[#EAE6D3]">
            Data Privacy & Ownership Export
          </h2>
        </div>
        <p className="text-xs text-[#D8D2B5]/85 leading-relaxed">
          MEDISCOPE AI stores only general biomedical investigations, citations, and account security metadata. Personal clinical or patient medical records are strictly prohibited. You can export all your records or permanently delete your account below.
        </p>
        <button type="button" onClick={() => void handleExport()} className="btn-cyan">
          <Download className="h-4 w-4" />
          Export My Research Data (JSON)
        </button>
      </section>

      {/* Security Audit Log */}
      <section className="lab-panel p-5 space-y-3">
        <h2 className="heading-condensed text-xl font-bold uppercase text-[#EAE6D3]">
          Security Event History
        </h2>
        <div className="max-h-60 overflow-y-auto space-y-1.5">
          {events.length === 0 ? (
            <p className="text-xs text-[#D8D2B5]/65">No audit events recorded.</p>
          ) : (
            events.map((ev) => (
              <div key={ev.id} className="rounded border border-[#53D4DE]/15 bg-[#0D1415] px-3 py-2 flex items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-mono text-[#53D4DE] mr-2">{ev.eventType}</span>
                  <span className="text-[#EAE6D3]">{ev.description}</span>
                </div>
                <span className="font-mono text-[10px] text-[#D8D2B5]/60 shrink-0">
                  {new Date(ev.timestamp).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Account Deletion */}
      <section className="rounded-xl border border-red-500/40 bg-red-950/20 p-5 space-y-3">
        <h2 className="heading-condensed text-xl font-bold uppercase text-red-300 flex items-center gap-2">
          <Trash2 className="h-5 w-5" />
          Danger Zone: Permanent Account Deletion
        </h2>
        <p className="text-xs text-[#D8D2B5]/80">
          Enter your email address (<span className="font-mono text-[#EAE6D3]">{user?.email}</span>) to permanently purge your user account, active sessions, investigations, and reports.
        </p>
        <form onSubmit={handleDeleteAccount} className="flex flex-col sm:flex-row gap-3">
          <input
            type="email"
            required
            value={confirmEmail}
            onChange={(e) => setConfirmEmail(e.target.value)}
            placeholder="Confirm your account email"
            className="lab-input flex-1"
          />
          <button
            type="submit"
            className="rounded-lg border border-red-400 bg-red-500/20 px-4 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/35"
          >
            Delete Account Permanently
          </button>
        </form>
      </section>
    </div>
  );
};
