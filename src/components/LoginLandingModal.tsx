import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BranchConfig } from '../types';
import { gregorianToEthiopian } from '../utils/ethiopianDate';
import { PWAInstallButton } from './PWAInstallButton';
import {
  ShieldCheck,
  Vault,
  Users,
  Building2,
  KeyRound,
  ArrowRight,
  Eye,
  EyeOff,
  Delete,
  Lock,
  CheckCircle2,
  AlertCircle,
  User,
} from 'lucide-react';

interface LoginLandingModalProps {
  config: BranchConfig;
  currentDate: string;
  currentOperator?: { role: string; name: string };
  onEnter: (operatorRole: string, operatorName: string, remember?: boolean) => void;
}

type RoleId = 'manager' | 'scso' | 'teller' | 'auditor';

const MAX_PIN_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 30;

export const LoginLandingModal: React.FC<LoginLandingModalProps> = ({
  config,
  currentDate,
  currentOperator,
  onEnter,
}) => {
  const roles: Array<{
    id: RoleId;
    shortTitle: string;
    title: string;
    defaultName: string;
    scope: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    {
      id: 'manager',
      shortTitle: 'Branch Manager',
      title: 'Branch Manager / Supervisor',
      defaultName: config.managerName,
      scope: 'Approvals & Lock Control',
      icon: Building2,
    },
    {
      id: 'scso',
      shortTitle: 'SCSO-CASH',
      title: 'SCSO-CASH / Chief Vault Custodian',
      defaultName: config.scsoName || config.cashierName,
      scope: 'Vault Count & Verification',
      icon: Vault,
    },
    {
      id: 'teller',
      shortTitle: 'Teller / ATM',
      title: 'Senior Teller / ATM Custodian',
      defaultName: 'Branch Teller Operator',
      scope: 'Advances & Till Clearing',
      icon: Users,
    },
    {
      id: 'auditor',
      shortTitle: 'Internal Audit',
      title: 'Internal Auditor / Inspector',
      defaultName: 'Internal Control & Audit',
      scope: 'GL Review & Audit Logs',
      icon: ShieldCheck,
    },
  ];

  const detectInitialRole = (): RoleId => {
    const r = (currentOperator?.role || '').toLowerCase();
    if (r.includes('scso') || r.includes('custodian')) return 'scso';
    if (r.includes('teller') || r.includes('atm')) return 'teller';
    if (r.includes('audit')) return 'auditor';
    return 'manager';
  };

  const [selectedRole, setSelectedRole] = useState<RoleId>(detectInitialRole);
  const [operatorName, setOperatorName] = useState<string>(() => {
    if (currentOperator?.name) return currentOperator.name;
    return config.managerName;
  });
  const [pin, setPin] = useState<string>('');
  const [showPin, setShowPin] = useState<boolean>(false);
  const [rememberDuty, setRememberDuty] = useState<boolean>(true);
  const [pinError, setPinError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState<number>(0);
  const [failedAttempts, setFailedAttempts] = useState<number>(0);
  const [lockoutRemaining, setLockoutRemaining] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<string>('');
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);
  const [gifError, setGifError] = useState<boolean>(false);
  const [emblemError, setEmblemError] = useState<boolean>(false);

  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const currentRoleObj = roles.find((r) => r.id === selectedRole) || roles[0];
  const expectedManagerPin = (config.managerPin || '1234').trim();

  // Live clock
  useEffect(() => {
    const update = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  // Lockout countdown timer
  useEffect(() => {
    if (lockoutRemaining <= 0) return;
    const timer = setInterval(() => {
      setLockoutRemaining((prev) => {
        if (prev <= 1) {
          setFailedAttempts(0);
          setPinError(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [lockoutRemaining]);

  const handleSelectRole = (roleId: RoleId) => {
    if (isAuthenticating) return;
    const role = roles.find((r) => r.id === roleId) || roles[0];
    setSelectedRole(roleId);
    setOperatorName(role.defaultName);
    setPin('');
    setPinError(null);
  };

  const triggerFailure = useCallback((message: string, incrementAttempts = true) => {
    setPinError(message);
    setShakeKey((k) => k + 1);
    setPin('');
    if (incrementAttempts) {
      setFailedAttempts((prev) => {
        const next = prev + 1;
        if (next >= MAX_PIN_ATTEMPTS) {
          setLockoutRemaining(LOCKOUT_SECONDS);
          setPinError(`Too many failed attempts. Locked for ${LOCKOUT_SECONDS}s.`);
        }
        return next;
      });
    }
  }, []);

  const verifyAndLogin = useCallback(
    (pinToVerify: string) => {
      if (isAuthenticating || lockoutRemaining > 0) return;
      const trimmedName = operatorName.trim() || currentRoleObj.defaultName;

      if (pinToVerify.length !== 4) {
        triggerFailure('Enter your 4-digit security PIN.', false);
        return;
      }

      const isValid =
        selectedRole === 'manager'
          ? pinToVerify === expectedManagerPin
          : pinToVerify === '1234' || pinToVerify === expectedManagerPin;

      if (!isValid) {
        const left = Math.max(0, MAX_PIN_ATTEMPTS - (failedAttempts + 1));
        triggerFailure(
          left > 0
            ? `Incorrect PIN. ${left} attempt${left === 1 ? '' : 's'} remaining.`
            : `Too many failed attempts. Locked for ${LOCKOUT_SECONDS}s.`,
          true
        );
        return;
      }

      setPinError(null);
      setIsAuthenticating(true);
      setTimeout(() => {
        onEnter(currentRoleObj.title, trimmedName, rememberDuty);
      }, 480);
    },
    [
      isAuthenticating,
      lockoutRemaining,
      operatorName,
      currentRoleObj,
      selectedRole,
      expectedManagerPin,
      failedAttempts,
      triggerFailure,
      onEnter,
      rememberDuty,
    ]
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (isAuthenticating || lockoutRemaining > 0) return;
      setPinError(null);
      setPin((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + digit;
        if (next.length === 4) {
          setTimeout(() => verifyAndLogin(next), 120);
        }
        return next;
      });
    },
    [isAuthenticating, lockoutRemaining, verifyAndLogin]
  );

  const handleBackspace = useCallback(() => {
    if (isAuthenticating || lockoutRemaining > 0) return;
    setPin((prev) => prev.slice(0, -1));
    setPinError(null);
  }, [isAuthenticating, lockoutRemaining]);

  const handleClear = useCallback(() => {
    if (isAuthenticating || lockoutRemaining > 0) return;
    setPin('');
    setPinError(null);
  }, [isAuthenticating, lockoutRemaining]);

  // Keyboard support for PIN entry when not typing in the operator name field
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement === nameInputRef.current) {
        if (e.key === 'Enter') {
          e.preventDefault();
          nameInputRef.current?.blur();
        }
        return;
      }
      if (isAuthenticating || lockoutRemaining > 0) return;

      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        verifyAndLogin(pin);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAuthenticating, lockoutRemaining, handleDigit, handleBackspace, handleClear, verifyAndLogin, pin]);

  const handleQuickDemoAccess = () => {
    if (isAuthenticating || lockoutRemaining > 0) return;
    const trimmedName = operatorName.trim() || currentRoleObj.defaultName;
    setPinError(null);
    setIsAuthenticating(true);
    setTimeout(() => {
      onEnter(currentRoleObj.title, trimmedName, rememberDuty);
    }, 360);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060b14] p-0 sm:p-4 lg:p-6 overflow-y-auto animate-fadeIn">
      {/* Subtle atmospheric backdrop tinted to match the vault GIF */}
      <div className="fixed inset-0 -z-10 overflow-hidden bg-[#060b14]">
        <div className="absolute -top-40 -left-40 w-[34rem] h-[34rem] bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-40 -right-40 w-[34rem] h-[34rem] bg-sky-600/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Main Split-Screen Portal Card */}
      <div className="relative w-full max-w-6xl min-h-screen sm:min-h-0 sm:rounded-2xl overflow-hidden bg-[#0b1322] border-0 sm:border sm:border-cyan-500/20 shadow-[0_24px_80px_rgba(0,0,0,0.7)] grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* LEFT STAGE: Animated Vault GIF Intro & Branch Overview */}
        <section className="lg:col-span-7 relative flex flex-col justify-between bg-[#070d18] min-h-[260px] sm:min-h-[320px] lg:min-h-[640px] overflow-hidden">
          {!gifError ? (
            <img
              src="/assets/aistudio/1797711235278_42964a02.gif"
              alt="Siinqee Bank high-security vault interior"
              onError={() => setGifError(true)}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#081224] via-[#0d1f36] to-[#060b14]" />
          )}

          {/* Measured contrast scrim so foreground typography exceeds 4.5:1 */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#060b14] via-[#060b14]/55 to-[#060b14]/65" />

          {/* Top Brand Lockup */}
          <div className="relative z-10 flex items-center justify-between gap-4 p-5 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl overflow-hidden border border-amber-400/50 bg-[#060b14] shrink-0 flex items-center justify-center shadow-md">
                {!emblemError ? (
                  <img
                    src="/src/assets/images/siinqee_gold_emblem_1797709928640.jpg"
                    alt="Siinqee Bank emblem"
                    onError={() => setEmblemError(true)}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-amber-400 font-black text-xl">S</span>
                )}
              </div>
              <div className="min-w-0">
                <div className="text-base sm:text-lg font-bold tracking-tight text-white leading-tight whitespace-nowrap">
                  Siinqee Bank
                </div>
                <div className="text-xs text-cyan-200/80 whitespace-nowrap">
                  Baankii Siinqee · {config.branchName}
                </div>
              </div>
            </div>

            <div className="hidden sm:flex items-center gap-2 text-xs font-mono tabular-nums text-cyan-100/85 whitespace-nowrap">
              <span>{currentTime || '--:--:--'}</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="text-amber-300/90 font-sans">{gregorianToEthiopian(currentDate)}</span>
            </div>
          </div>

          {/* Bottom Editorial Headline & Feature Summary */}
          <div className="relative z-10 p-5 sm:p-8 pt-12 space-y-5">
            <div className="space-y-2 max-w-xl">
              <div className="text-xs font-medium tracking-wide text-cyan-300">
                Branch {config.branchCode} · {config.district} District
              </div>
              <h1
                className="text-2xl sm:text-4xl font-bold tracking-tight text-white leading-tight"
                style={{ textWrap: 'balance' }}
              >
                Smart Cash Position &amp; GL Reconciliation
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed max-w-lg">
                Manage Conventional and Ihsan Islamic vaults, clear teller denominations with dual
                custody sign-offs, and reconcile daily cash against the General Ledger.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/15 text-xs">
              <div>
                <div className="font-semibold text-white">Dual Vaults</div>
                <div className="text-slate-300/80 mt-0.5 leading-snug">
                  Conventional &amp; Ihsan books
                </div>
              </div>
              <div>
                <div className="font-semibold text-white">12 Denominations</div>
                <div className="text-slate-300/80 mt-0.5 leading-snug">
                  Bundles, bricks &amp; loose cash
                </div>
              </div>
              <div>
                <div className="font-semibold text-white">GL Audit Trail</div>
                <div className="text-slate-300/80 mt-0.5 leading-snug">
                  Vouchers, variances &amp; sign-off
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: Color-Matched Operator Sign-In Console */}
        <section className="lg:col-span-5 flex flex-col justify-between bg-[#0c1526] p-5 sm:p-8 lg:p-8 border-t lg:border-t-0 lg:border-l border-cyan-500/15">
          <div className="space-y-5 my-auto">
            {/* Heading */}
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Operator Sign-In</h2>
              <p className="text-xs text-slate-400 mt-1">
                Choose your duty role and enter your 4-digit security PIN.
              </p>
            </div>

            {/* 1. Role Selection (2x2 clean grid) */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-300">Duty Role</div>
              <div className="grid grid-cols-2 gap-2">
                {roles.map((role) => {
                  const Icon = role.icon;
                  const active = selectedRole === role.id;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      disabled={isAuthenticating}
                      onClick={() => handleSelectRole(role.id)}
                      className={`text-left p-2.5 rounded-xl border transition-colors cursor-pointer min-h-[58px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                        active
                          ? 'bg-cyan-500/12 border-cyan-400/70 text-white'
                          : 'bg-[#08101e] border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Icon
                            className={`w-3.5 h-3.5 shrink-0 ${
                              active ? 'text-cyan-300' : 'text-slate-400'
                            }`}
                          />
                          <span className="text-xs font-semibold truncate">{role.shortTitle}</span>
                        </div>
                        {active && <CheckCircle2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-1">{role.scope}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Operator Name Input */}
            <div className="space-y-1.5">
              <label htmlFor="operator-name-input" className="text-xs font-medium text-slate-300 block">
                Operator Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="operator-name-input"
                  ref={nameInputRef}
                  type="text"
                  value={operatorName}
                  disabled={isAuthenticating}
                  onChange={(e) => setOperatorName(e.target.value)}
                  placeholder={currentRoleObj.defaultName}
                  className="w-full h-11 pl-9 pr-3 rounded-xl bg-[#08101e] border border-slate-800 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 text-sm text-white placeholder-slate-500 transition-colors"
                />
              </div>
            </div>

            {/* 3. PIN Display & Controls */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">Security PIN</span>
                <button
                  type="button"
                  onClick={() => setShowPin((s) => !s)}
                  className="text-[11px] font-medium text-cyan-300/90 hover:text-cyan-200 flex items-center gap-1 cursor-pointer"
                >
                  {showPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showPin ? 'Hide' : 'Show'}</span>
                </button>
              </div>

              {/* 4-Slot PIN Boxes */}
              <div
                key={shakeKey}
                className={`grid grid-cols-4 gap-2.5 ${pinError ? 'animate-shake' : ''}`}
                aria-label="4-digit PIN entry"
              >
                {[0, 1, 2, 3].map((idx) => {
                  const char = pin[idx];
                  const isActiveSlot = pin.length === idx && lockoutRemaining === 0;
                  return (
                    <div
                      key={idx}
                      className={`h-12 rounded-xl border flex items-center justify-center font-mono text-lg font-bold transition-colors ${
                        lockoutRemaining > 0
                          ? 'bg-red-950/20 border-red-500/40 text-red-300'
                          : pinError
                            ? 'bg-red-950/20 border-red-500/60 text-white'
                            : char !== undefined
                              ? 'bg-cyan-500/10 border-cyan-400 text-cyan-200'
                              : isActiveSlot
                                ? 'bg-[#08101e] border-cyan-500/50 text-slate-500'
                                : 'bg-[#08101e] border-slate-800 text-slate-600'
                      }`}
                    >
                      {char !== undefined ? (showPin ? char : '•') : ''}
                    </div>
                  );
                })}
              </div>

              {/* Status / Error Message */}
              <div className="min-h-[18px] flex items-center justify-center text-center">
                {lockoutRemaining > 0 ? (
                  <span className="text-[11px] font-medium text-red-300 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>Keypad temporarily locked ({lockoutRemaining}s)</span>
                  </span>
                ) : pinError ? (
                  <span className="text-[11px] font-medium text-red-300 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{pinError}</span>
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-500">
                    Type on keyboard or tap keypad · Default PIN: 1234
                  </span>
                )}
              </div>

              {/* Numeric Keypad */}
              <div className="grid grid-cols-3 gap-2 pt-0.5">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    disabled={isAuthenticating || lockoutRemaining > 0}
                    onClick={() => handleDigit(digit)}
                    className="h-11 rounded-xl bg-[#08101e] hover:bg-[#111f36] active:bg-cyan-500/20 border border-slate-800 hover:border-cyan-500/40 text-sm font-mono tabular-nums font-semibold text-slate-100 transition-colors cursor-pointer disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    {digit}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={isAuthenticating || lockoutRemaining > 0 || pin.length === 0}
                  onClick={handleClear}
                  className="h-11 rounded-xl bg-[#08101e] hover:bg-[#111f36] border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  Clear
                </button>
                <button
                  type="button"
                  disabled={isAuthenticating || lockoutRemaining > 0}
                  onClick={() => handleDigit('0')}
                  className="h-11 rounded-xl bg-[#08101e] hover:bg-[#111f36] active:bg-cyan-500/20 border border-slate-800 hover:border-cyan-500/40 text-sm font-mono tabular-nums font-semibold text-slate-100 transition-colors cursor-pointer disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  0
                </button>
                <button
                  type="button"
                  disabled={isAuthenticating || lockoutRemaining > 0 || pin.length === 0}
                  onClick={handleBackspace}
                  aria-label="Delete last digit"
                  className="h-11 rounded-xl bg-[#08101e] hover:bg-[#111f36] border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer flex items-center justify-center disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  <Delete className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Primary CTA + Remember Toggle + Demo Bypass */}
            <div className="space-y-3 pt-1">
              <button
                type="button"
                disabled={isAuthenticating || lockoutRemaining > 0}
                onClick={() => verifyAndLogin(pin)}
                className="w-full h-11 rounded-xl bg-cyan-400 hover:bg-cyan-300 active:bg-cyan-500 text-[#060b14] font-bold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
              >
                {isAuthenticating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-[#060b14] border-t-transparent rounded-full animate-spin" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <KeyRound className="w-4 h-4" />
                    <span>Sign In to Vault</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="flex items-center justify-between gap-2 text-xs">
                <label className="flex items-center gap-2 text-slate-400 hover:text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberDuty}
                    onChange={(e) => setRememberDuty(e.target.checked)}
                    className="rounded border-slate-700 bg-[#08101e] text-cyan-400 focus:ring-cyan-400/30"
                  />
                  <span>Remember operator</span>
                </label>

                <button
                  type="button"
                  disabled={isAuthenticating || lockoutRemaining > 0}
                  onClick={handleQuickDemoAccess}
                  className="font-medium text-amber-300/90 hover:text-amber-200 underline underline-offset-4 cursor-pointer disabled:opacity-40 whitespace-nowrap"
                >
                  Quick Demo Access
                </button>
              </div>
            </div>
          </div>

          {/* Minimal Footer */}
          <div className="pt-5 mt-5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <div className="flex items-center gap-2">
              <PWAInstallButton />
              <span className="sm:hidden">{gregorianToEthiopian(currentDate)}</span>
            </div>
            <span className="font-medium text-slate-400">© Ermi - All Rights Reserved</span>
          </div>
        </section>
      </div>
    </div>
  );
};
