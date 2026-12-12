import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Atom, KeyRound, MailCheck, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { apiClient, ApiError } from '../services/apiClient';
import { MedicalDisclaimerBanner } from '../components/MedicalDisclaimerBanner';

type AuthMode = 'login' | 'register' | 'reset' | 'verify';

export const AuthPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialMode = (searchParams.get('mode') as AuthMode) || 'login';
  const [mode, setMode] = useState<AuthMode>(
    ['login', 'register', 'reset', 'verify'].includes(initialMode) ? initialMode : 'login'
  );

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [affiliation, setAffiliation] = useState('');
  const [verifyToken, setVerifyToken] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login(email.trim(), password);
        navigate('/app/command-center');
      } else if (mode === 'register') {
        await register(email.trim(), password, displayName.trim(), affiliation.trim() || undefined);
        navigate('/app/command-center');
      } else if (mode === 'reset') {
        const res = await apiClient.requestPasswordReset(email.trim());
        setNotice(res.message);
      } else if (mode === 'verify') {
        const res = await apiClient.verifyEmail(verifyToken.trim());
        setNotice(res.message);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Authentication service unreachable. Ensure Spring Boot backend is running.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen lab-blueprint-bg flex flex-col justify-center px-4 py-10">
      <div className="max-w-md w-full mx-auto space-y-5">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-mono text-[#53D4DE] hover:text-[#7CE4EC]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          RETURN TO LABORATORY ENTRANCE
        </Link>

        <div className="lab-panel p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-[#19352F] border border-[#A8D96C]/60 flex items-center justify-center">
              <Atom className="h-6 w-6 text-[#A8D96C]" />
            </div>
            <div>
              <h1 className="heading-condensed text-2xl font-extrabold uppercase text-[#EAE6D3]">
                {mode === 'login' && 'Researcher Sign In'}
                {mode === 'register' && 'Create Lab Credentials'}
                {mode === 'reset' && 'Password Recovery'}
                {mode === 'verify' && 'Verify Email Token'}
              </h1>
              <p className="font-mono text-[11px] text-[#53D4DE]">MEDISCOPE AI // ACCESS CONTROL</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#0D1415] p-1 border border-[#53D4DE]/20">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setNotice(null);
              }}
              className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                mode === 'login' ? 'bg-[#19352F] text-[#A8D96C]' : 'text-[#D8D2B5]/70 hover:text-[#EAE6D3]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
                setNotice(null);
              }}
              className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                mode === 'register' ? 'bg-[#19352F] text-[#A8D96C]' : 'text-[#D8D2B5]/70 hover:text-[#EAE6D3]'
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div className="rounded-lg border border-red-400/50 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200" role="alert">
              {error}
            </div>
          )}

          {notice && (
            <div className="rounded-lg border border-[#A8D96C]/50 bg-[#A8D96C]/10 px-3.5 py-2.5 text-xs text-[#BCE884]" role="status">
              {notice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#D8D2B5] mb-1.5" htmlFor="auth-display-name">
                    Researcher Name
                  </label>
                  <input
                    id="auth-display-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Dr. Elena Vance"
                    className="lab-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#D8D2B5] mb-1.5" htmlFor="auth-affiliation">
                    Laboratory / Affiliation (Optional)
                  </label>
                  <input
                    id="auth-affiliation"
                    type="text"
                    maxLength={120}
                    value={affiliation}
                    onChange={(e) => setAffiliation(e.target.value)}
                    placeholder="Institute of Translational Science"
                    className="lab-input"
                  />
                </div>
              </>
            )}

            {mode !== 'verify' && (
              <div>
                <label className="block text-xs font-medium text-[#D8D2B5] mb-1.5" htmlFor="auth-email">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="researcher@sciencekingdom.org"
                  className="lab-input"
                />
              </div>
            )}

            {(mode === 'login' || mode === 'register') && (
              <div>
                <label className="block text-xs font-medium text-[#D8D2B5] mb-1.5" htmlFor="auth-password">
                  Password {mode === 'register' && <span className="text-[#D8D2B5]/60">(min 10 chars)</span>}
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={mode === 'register' ? 10 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="lab-input"
                />
              </div>
            )}

            {mode === 'verify' && (
              <div>
                <label className="block text-xs font-medium text-[#D8D2B5] mb-1.5" htmlFor="auth-token">
                  Verification Token
                </label>
                <input
                  id="auth-token"
                  type="text"
                  required
                  value={verifyToken}
                  onChange={(e) => setVerifyToken(e.target.value)}
                  placeholder="Paste verification token"
                  className="lab-input font-mono"
                />
              </div>
            )}

            <button type="submit" disabled={submitting} className="btn-science w-full py-2.5">
              <ShieldCheck className="h-4 w-4" />
              {submitting
                ? 'Authenticating...'
                : mode === 'login'
                ? 'Initialize Lab Session'
                : mode === 'register'
                ? 'Provision Researcher Account'
                : mode === 'reset'
                ? 'Request Reset Token'
                : 'Verify Email'}
            </button>
          </form>

          <div className="flex items-center justify-between text-xs text-[#D8D2B5]/70 pt-2 border-t border-[#53D4DE]/15">
            <button
              type="button"
              onClick={() => {
                setMode('reset');
                setError(null);
                setNotice(null);
              }}
              className="inline-flex items-center gap-1 hover:text-[#53D4DE]"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Reset Password
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('verify');
                setError(null);
                setNotice(null);
              }}
              className="inline-flex items-center gap-1 hover:text-[#A8D96C]"
            >
              <MailCheck className="h-3.5 w-3.5" />
              Verify Token
            </button>
          </div>
        </div>

        <MedicalDisclaimerBanner compact />
      </div>
    </div>
  );
};
