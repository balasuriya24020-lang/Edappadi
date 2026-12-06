import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MessageSquareCode,
  ShieldCheck,
  Truck,
  User,
  X,
} from 'lucide-react';
import { apiFetch, ApiError } from '../lib/api';
import type { AuthUser, LocationItem, UserRole } from '../types';

interface AuthModalProps {
  open: boolean;
  initialRole?: UserRole;
  locations: LocationItem[];
  selectedLocationId: number | null;
  onClose: () => void;
  onAuthenticated: (token: string, user: AuthUser) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  initialRole = 'customer',
  locations,
  selectedLocationId,
  onClose,
  onAuthenticated,
}) => {
  const [role, setRole] = useState<UserRole>(initialRole);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [authMethod, setAuthMethod] = useState<'password' | 'otp'>('password');

  // Shared fields
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Admin fields
  const [adminIdentifier, setAdminIdentifier] = useState('');
  const [adminRequiresSetup, setAdminRequiresSetup] = useState(false);
  const [adminHint, setAdminHint] = useState<{
    name: string;
    email: string;
    mobile: string;
  } | null>(null);

  // Delivery partner fields
  const [vehicleType, setVehicleType] = useState('Two-Wheeler');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [serviceLocationId, setServiceLocationId] = useState<number>(
    selectedLocationId || locations[0]?.id || 1
  );

  // Free Local Demo OTP state
  const [otpCode, setOtpCode] = useState('');
  const [generatedDemoOtp, setGeneratedDemoOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpInfoMsg, setOtpInfoMsg] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setRole(initialRole);
    setMode('login');
    setError('');
    setOtpSent(false);
    setOtpCode('');
    setGeneratedDemoOtp('');
    setOtpInfoMsg('');

    apiFetch<{ requiresSetup: boolean; adminHint: { name: string; email: string; mobile: string } | null }>(
      '/api/auth/admin/status'
    )
      .then((res) => {
        setAdminRequiresSetup(res.requiresSetup);
        setAdminHint(res.adminHint);
        if (res.requiresSetup && res.adminHint) {
          setAdminIdentifier(res.adminHint.email);
        }
      })
      .catch(() => null);
  }, [open, initialRole]);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = setInterval(() => setOtpCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [otpCooldown]);

  if (!open) return null;

  const handleRequestOtp = async () => {
    setError('');
    setOtpInfoMsg('');
    setLoading(true);
    try {
      const purpose = role === 'delivery' ? 'delivery_auth' : 'customer_auth';
      const res = await apiFetch<{
        ok: boolean;
        message: string;
        demoOtp?: string;
        cooldownSeconds?: number;
      }>('/api/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ mobile, purpose }),
      });
      setOtpSent(true);
      setOtpCooldown(res.cooldownSeconds || 20);
      setGeneratedDemoOtp(res.demoOtp || '');
      setOtpInfoMsg(res.message);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (typeof err.payload?.cooldownSeconds === 'number') {
          setOtpCooldown(err.payload.cooldownSeconds);
        }
      } else {
        setError('Unable to generate verification code.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (role === 'admin') {
        if (adminRequiresSetup) {
          const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/admin/setup', {
            method: 'POST',
            body: JSON.stringify({
              identifier: adminIdentifier,
              password,
              confirmPassword,
            }),
          });
          onAuthenticated(res.token, res.user);
          onClose();
          return;
        }
        const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/admin/login', {
          method: 'POST',
          body: JSON.stringify({
            identifier: adminIdentifier,
            password,
          }),
        });
        onAuthenticated(res.token, res.user);
        onClose();
        return;
      }

      if (role === 'customer') {
        if (mode === 'register') {
          const res = await apiFetch<{ token: string; user: AuthUser }>(
            '/api/auth/customer/register',
            {
              method: 'POST',
              body: JSON.stringify({
                name,
                mobile,
                email,
                password: authMethod === 'password' ? password : password || undefined,
                otp: authMethod === 'otp' ? otpCode : undefined,
                preferredLocationId: selectedLocationId,
              }),
            }
          );
          onAuthenticated(res.token, res.user);
          onClose();
        } else {
          const res = await apiFetch<{ token: string; user: AuthUser }>(
            '/api/auth/customer/login',
            {
              method: 'POST',
              body: JSON.stringify({
                mobile,
                password: authMethod === 'password' ? password : undefined,
                otp: authMethod === 'otp' ? otpCode : undefined,
              }),
            }
          );
          onAuthenticated(res.token, res.user);
          onClose();
        }
        return;
      }

      if (role === 'delivery') {
        if (mode === 'register') {
          const res = await apiFetch<{ token: string; user: AuthUser }>(
            '/api/auth/delivery/register',
            {
              method: 'POST',
              body: JSON.stringify({
                name,
                mobile,
                email,
                password,
                otp: authMethod === 'otp' && otpCode ? otpCode : undefined,
                vehicleType,
                vehicleNumber,
                serviceLocationId,
              }),
            }
          );
          onAuthenticated(res.token, res.user);
          onClose();
        } else {
          const res = await apiFetch<{ token: string; user: AuthUser }>(
            '/api/auth/delivery/login',
            {
              method: 'POST',
              body: JSON.stringify({
                mobile,
                password: authMethod === 'password' ? password : undefined,
                otp: authMethod === 'otp' ? otpCode : undefined,
              }),
            }
          );
          onAuthenticated(res.token, res.user);
          onClose();
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white border border-[#DCE6DC] shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Branded Header with Official Logo */}
        <div className="bg-[#14532D] px-6 py-5 text-white relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login modal"
            className="absolute right-4 top-4 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3.5">
            <img
              src="/logo.png"
              alt="EDAPPADI EXPRESS Official Logo"
              className="w-14 h-14 rounded-2xl bg-white p-1 object-contain shrink-0"
            />
            <div>
              <h2 className="text-lg font-bold tracking-tight leading-tight">EDAPPADI EXPRESS</h2>
              <p className="text-xs text-[#FEF08A] font-medium mt-0.5">உங்கள் ஊர், உங்கள் சேவை!</p>
              <p className="text-[11px] text-white/80 mt-0.5">
                {role === 'admin'
                  ? 'Admin Portal'
                  : role === 'delivery'
                  ? 'Delivery Partner Portal'
                  : 'Customer Account'}
              </p>
            </div>
          </div>

          {/* Role Switcher */}
          <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl bg-black/20 p-1">
            {(
              [
                { id: 'customer', label: 'Customer', Icon: User },
                { id: 'delivery', label: 'Delivery', Icon: Truck },
                { id: 'admin', label: 'Admin', Icon: ShieldCheck },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setRole(id);
                  setMode('login');
                  setError('');
                  setOtpInfoMsg('');
                  setGeneratedDemoOtp('');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  role === id
                    ? 'bg-[#FACC15] text-[#111C14]'
                    : 'text-white/85 hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[72vh] overflow-y-auto">
          {/* Customer / Delivery Login vs Register tabs */}
          {role !== 'admin' && (
            <div className="flex items-center justify-between gap-2 border-b border-[#E5ECE5] pb-3">
              <div className="flex gap-1.5 bg-[#F2F6F1] p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                    mode === 'login' ? 'bg-white text-[#14532D] shadow-xs' : 'text-[#4B5E4F]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                    mode === 'register' ? 'bg-white text-[#14532D] shadow-xs' : 'text-[#4B5E4F]'
                  }`}
                >
                  Register
                </button>
              </div>

              <div className="flex gap-1 bg-[#F2F6F1] p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod('password');
                    setError('');
                  }}
                  className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg transition-colors flex items-center gap-1 ${
                    authMethod === 'password'
                      ? 'bg-white text-[#14532D] shadow-xs'
                      : 'text-[#4B5E4F]'
                  }`}
                >
                  <Lock className="w-3 h-3" />
                  Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod('otp');
                    setError('');
                  }}
                  className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg transition-colors flex items-center gap-1 ${
                    authMethod === 'otp' ? 'bg-white text-[#14532D] shadow-xs' : 'text-[#4B5E4F]'
                  }`}
                >
                  <MessageSquareCode className="w-3 h-3" />
                  Demo OTP
                </button>
              </div>
            </div>
          )}

          {/* Error & Info Messages */}
          {error && (
            <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-xs text-[#991B1B] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          {otpInfoMsg && (
            <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] p-3 text-xs text-[#166534] space-y-1.5">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{otpInfoMsg}</span>
              </div>
              {generatedDemoOtp && (
                <div className="flex items-center justify-between rounded-lg bg-white border border-[#BBF7D0] px-3 py-2">
                  <span className="text-[#233327]">
                    Local Demo Code:{' '}
                    <strong className="font-mono text-sm tracking-widest text-[#14532D]">
                      {generatedDemoOtp}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setOtpCode(generatedDemoOtp)}
                    className="text-[11px] font-bold text-[#15803D] hover:underline"
                  >
                    Fill Code
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ================= ADMIN FORM ================= */}
          {role === 'admin' && (
            <div className="space-y-3.5">
              {adminRequiresSetup ? (
                <div className="rounded-xl bg-[#FEFCE8] border border-[#FDE047] p-3.5 text-xs text-[#713F12] space-y-1">
                  <div className="font-bold text-[#14532D] flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4" />
                    One-Time Local Admin Setup
                  </div>
                  <p>
                    Choose your Admin password for{' '}
                    <strong>{adminHint?.name || 'Suriya'}</strong> ({adminHint?.mobile || '6380973530'}).
                    Stored securely in your local SQLite database — no external services needed.
                  </p>
                </div>
              ) : (
                <p className="text-xs text-[#4B5E4F]">
                  Authorized Admins can sign in using Name, Email, or Mobile Number. Public Admin
                  registration is disabled.
                </p>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#233327] mb-1">
                  Name, Email, or Mobile Number
                </label>
                <input
                  type="text"
                  required
                  value={adminIdentifier}
                  onChange={(e) => setAdminIdentifier(e.target.value)}
                  placeholder="Suriya / suriyasudhakars123@gmail.com / 6380973530"
                  className="w-full min-h-[44px] rounded-xl border border-[#CBD8CB] px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#233327] mb-1">
                  {adminRequiresSetup ? 'Create Admin Password (8+ chars)' : 'Admin Password'}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={adminRequiresSetup ? 8 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter secure password"
                    className="w-full min-h-[44px] rounded-xl border border-[#CBD8CB] pl-3.5 pr-11 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-[#4B5E4F]"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {adminRequiresSetup && (
                <div>
                  <label className="block text-xs font-semibold text-[#233327] mb-1">
                    Confirm Admin Password
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter secure password"
                    className="w-full min-h-[44px] rounded-xl border border-[#CBD8CB] px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                  />
                </div>
              )}
            </div>
          )}

          {/* ================= CUSTOMER & DELIVERY FORM ================= */}
          {role !== 'admin' && (
            <div className="space-y-3.5">
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-[#233327] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Karthik Sundaram"
                    className="w-full min-h-[44px] rounded-xl border border-[#CBD8CB] px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#233327] mb-1">
                  10-Digit Mobile Number (India +91)
                </label>
                <div className="flex gap-2">
                  <div className="flex items-center px-3 rounded-xl bg-[#F2F6F1] border border-[#CBD8CB] text-sm font-semibold text-[#233327]">
                    +91
                  </div>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9876543210"
                    className="flex-1 min-h-[44px] rounded-xl border border-[#CBD8CB] px-3.5 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                  />
                </div>
              </div>

              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-[#233327] mb-1">
                    Email Address {role === 'customer' ? '(Optional)' : ''}
                  </label>
                  <input
                    type="email"
                    required={role === 'delivery'}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full min-h-[44px] rounded-xl border border-[#CBD8CB] px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                  />
                </div>
              )}

              {authMethod === 'otp' && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={loading || mobile.length !== 10 || otpCooldown > 0}
                      onClick={handleRequestOtp}
                      className="min-h-[42px] px-4 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#166534] disabled:opacity-50 transition-colors whitespace-nowrap"
                    >
                      {otpCooldown > 0
                        ? `Resend in ${otpCooldown}s`
                        : otpSent
                        ? 'Resend Code'
                        : 'Get Local Demo OTP'}
                    </button>
                    <span className="text-[11px] text-[#4B5E4F]">
                      Free local verification · No SMS fees
                    </span>
                  </div>

                  {otpSent && (
                    <div>
                      <label className="block text-xs font-semibold text-[#233327] mb-1">
                        Enter 6-Digit Verification Code
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="6-digit code"
                        className="w-full min-h-[44px] rounded-xl border border-[#CBD8CB] px-3.5 text-sm font-mono tracking-widest tabular-nums focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                      />
                    </div>
                  )}
                </div>
              )}

              {(authMethod === 'password' || (role === 'delivery' && mode === 'register')) && (
                <div>
                  <label className="block text-xs font-semibold text-[#233327] mb-1">
                    Password {mode === 'register' ? '(Minimum 6 characters)' : ''}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={mode === 'register' ? 6 : 1}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full min-h-[44px] rounded-xl border border-[#CBD8CB] pl-3.5 pr-11 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-[#4B5E4F]"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              {role === 'delivery' && mode === 'register' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-[#233327] mb-1">
                      Vehicle Type
                    </label>
                    <select
                      value={vehicleType}
                      onChange={(e) => setVehicleType(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[#CBD8CB] px-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    >
                      <option value="Two-Wheeler">Two-Wheeler / Scooter</option>
                      <option value="Motorcycle">Motorcycle</option>
                      <option value="Electric Scooter">Electric Scooter</option>
                      <option value="Mini Auto">Mini Auto / Carrier</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#233327] mb-1">
                      Vehicle Number
                    </label>
                    <input
                      type="text"
                      required
                      value={vehicleNumber}
                      onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                      placeholder="TN 52 AB 1234"
                      className="w-full min-h-[44px] rounded-xl border border-[#CBD8CB] px-3 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#233327] mb-1">
                      Preferred Service Town
                    </label>
                    <select
                      value={serviceLocationId}
                      onChange={(e) => setServiceLocationId(Number(e.target.value))}
                      className="w-full min-h-[44px] rounded-xl border border-[#CBD8CB] px-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    >
                      {locations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name_en} ({loc.name_ta}) — {loc.pincode}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-[#4B5E4F] mt-1">
                      Note: Admin approval is required before accepting live deliveries.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || (role !== 'admin' && authMethod === 'otp' && !otpSent)}
            className="w-full min-h-[48px] rounded-xl bg-[#15803D] text-white font-bold text-sm hover:bg-[#166534] disabled:opacity-50 transition-colors"
          >
            {loading
              ? 'Please wait...'
              : role === 'admin'
              ? adminRequiresSetup
                ? 'Set Admin Password & Enter Dashboard'
                : 'Sign In as Admin'
              : mode === 'register'
              ? role === 'delivery'
                ? 'Submit Delivery Partner Application'
                : 'Create Customer Account'
              : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
};
