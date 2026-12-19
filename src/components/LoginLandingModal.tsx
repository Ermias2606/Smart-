import React, { useState, useEffect } from 'react';
import { BranchConfig } from '../types';
import { gregorianToEthiopian } from '../utils/ethiopianDate';
import { PWAInstallButton } from './PWAInstallButton';
import {
  ShieldCheck,
  Vault,
  Moon,
  Users,
  CheckCircle2,
  Lock,
  Unlock,
  KeyRound,
  ArrowRight,
  Fingerprint,
  Building2,
  Clock,
  Sparkles,
  Smartphone,
  Info,
  ChevronRight,
  Cpu,
  Radio,
  Server,
  Zap,
} from 'lucide-react';

interface LoginLandingModalProps {
  config: BranchConfig;
  currentDate: string;
  currentOperator?: { role: string; name: string };
  onEnter: (operatorRole: string, operatorName: string) => void;
}

export const LoginLandingModal: React.FC<LoginLandingModalProps> = ({
  config,
  currentDate,
  currentOperator,
  onEnter,
}) => {
  const [activeTab, setActiveTab] = useState<'intro' | 'login'>('intro');
  const [selectedRole, setSelectedRole] = useState<'manager' | 'scso' | 'teller' | 'auditor'>(
    (currentOperator?.role?.toLowerCase() as any) || 'manager'
  );
  const [pin, setPin] = useState<string>('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<string>('');
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);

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

  const roles = [
    {
      id: 'manager',
      title: 'Branch Manager / Supervisor',
      name: config.managerName,
      badge: 'Dual-Lock & Evacuation Authority',
      color: 'cyan',
      icon: Building2,
      desc: 'Authorizes dual locks, manages cash ceiling, approves armed evacuation transit orders.',
    },
    {
      id: 'scso',
      title: 'SCSO-CASH / Chief Vault Custodian',
      name: config.scsoName || config.cashierName,
      badge: 'Primary Vault Custody',
      color: 'emerald',
      icon: Vault,
      desc: 'Conducts physical denomination count, manages bundle reserve, verifies teller returns.',
    },
    {
      id: 'teller',
      title: 'Senior Teller / ATM Custodian',
      name: 'Branch Teller Operator',
      badge: 'Front-Line Cash Clearing',
      color: 'sky',
      icon: Users,
      desc: 'Handles morning vault advances, customer deposits/withdrawals, evening return denoms.',
    },
    {
      id: 'auditor',
      title: 'Internal Auditor / Inspector',
      name: 'Internal Control & Audit',
      badge: 'Compliance & Verification',
      color: 'purple',
      icon: ShieldCheck,
      desc: 'Inspects tamper-evident action audit trail, reconciles GL variances, verifies clean money.',
    },
  ];

  const currentRoleObj = roles.find((r) => r.id === selectedRole) || roles[0];

  const handleKeypadPress = (digit: string) => {
    if (isAuthenticating) return;
    if (pin.length < 4) {
      const newPin = pin + digit;
      setPin(newPin);
      setPinError(null);
      if (newPin.length === 4) {
        setTimeout(() => {
          submitLogin(newPin);
        }, 150);
      }
    }
  };

  const handleBackspace = () => {
    if (isAuthenticating) return;
    setPin((prev) => prev.slice(0, -1));
    setPinError(null);
  };

  const submitLogin = (pinToVerify = pin) => {
    if (pinToVerify.length === 4 || pinToVerify === '') {
      setIsAuthenticating(true);
      setTimeout(() => {
        onEnter(currentRoleObj.title, currentRoleObj.name);
      }, 700);
    } else {
      setPinError('Please enter a 4-digit security PIN (Default: 1234)');
    }
  };

  const handleQuickDemoEnter = (roleId: 'manager' | 'scso' | 'teller' | 'auditor') => {
    const role = roles.find((r) => r.id === roleId) || roles[0];
    setIsAuthenticating(true);
    setTimeout(() => {
      onEnter(role.title, role.name);
    }, 500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 md:p-6 overflow-y-auto animate-fadeIn select-none">
      {/* 1. Cinematic Background Using the User's Vault GIF with Cybernetic Scrim */}
      <div className="fixed inset-0 -z-10 overflow-hidden bg-[#070d18]">
        <img
          src="/assets/aistudio/1797711235278_42964a02.gif"
          alt="High-Security Vault Room"
          className="w-full h-full object-cover object-center filter brightness-[0.42] scale-105 transform transition-transform duration-1000"
          referrerPolicy="no-referrer"
        />
        {/* Color-matched gradient overlay tuned to the GIF's gunmetal slate & neon cyan illumination */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#060b14]/95 via-[#0b1322]/85 to-[#060b14]/75" />
        {/* Ambient neon cyan and electric blue aura matching vault laser rings */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-sky-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl h-80 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* 2. Cybernetic Glassmorphic Portal Container (Color-Matched to GIF) */}
      <div className="relative w-full max-w-4xl bg-[#0b1322]/90 backdrop-blur-2xl border border-cyan-500/35 rounded-2xl sm:rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.85)] shadow-cyan-950/50 overflow-hidden text-white flex flex-col my-auto max-h-[94vh]">
        {/* Top Laser Cyan & Amber Brand Accent Stripe */}
        <div className="h-1.5 w-full bg-gradient-to-r from-cyan-500 via-sky-400 via-amber-400 to-cyan-500 shrink-0 shadow-[0_0_12px_rgba(6,182,212,0.6)]" />

        {/* Portal Header */}
        <div className="px-4 sm:px-8 pt-4 sm:pt-5 pb-3 flex flex-wrap justify-between items-center gap-3 border-b border-cyan-900/40 shrink-0 bg-[#070e1c]/60">
          <div className="flex items-center gap-3">
            {/* Animated Brand Medallion with Neon Cyan Rim */}
            <div className="relative w-11 h-11 sm:w-13 sm:h-13 shrink-0 rounded-xl overflow-hidden shadow-lg border-2 border-cyan-400/80 p-0.5 bg-[#060b14] flex items-center justify-center">
              <img
                src="/src/assets/images/siinqee_gold_emblem_1797709928640.jpg"
                alt="Siinqee Bank Insignia"
                className="w-full h-full object-cover rounded-lg"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 rounded-xl border border-cyan-400/40 animate-pulse pointer-events-none" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black uppercase tracking-tight text-white flex items-center gap-1.5">
                  <span className="text-amber-400">Siinqee Bank</span>
                  <span className="text-cyan-300 text-xs sm:text-sm font-semibold hidden xs:inline">
                    / Baankii Siinqee
                  </span>
                </h1>
                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-cyan-950/80 text-cyan-300 border border-cyan-500/40 shadow-[0_0_10px_rgba(6,182,212,0.25)]">
                  v8.2 Vault
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-400 font-medium">
                Smart Cash Position System &bull; {config.branchName} ({config.branchCode})
              </p>
            </div>
          </div>

          {/* Right Mode Toggle & Live Telemetry Clock */}
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#070e1c]/90 border border-cyan-900/50 text-xs font-mono text-cyan-300">
              <Radio className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
              <span>{currentTime || '00:00:00'}</span>
              <span className="text-slate-600">&bull;</span>
              <span className="text-amber-400">{gregorianToEthiopian(currentDate)}</span>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="flex items-center p-1 bg-[#060b16] border border-cyan-900/60 rounded-xl text-xs font-bold shadow-inner">
              <button
                onClick={() => setActiveTab('intro')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'intro'
                    ? 'bg-gradient-to-r from-cyan-500 to-sky-600 text-slate-950 shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                    : 'text-slate-400 hover:text-cyan-300'
                }`}
              >
                <Vault className="w-3.5 h-3.5" />
                <span>Vault Intro</span>
              </button>
              <button
                onClick={() => setActiveTab('login')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'login'
                    ? 'bg-gradient-to-r from-cyan-500 to-sky-600 text-slate-950 shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                    : 'text-slate-400 hover:text-cyan-300'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Operator Sign-In</span>
              </button>
            </div>
          </div>
        </div>

        {/* Portal Body: Scrollable */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-7">
          {activeTab === 'intro' ? (
            /* TAB 1: VAULT INTRO FEATURING THE USER'S ANIMATED GIF */
            <div className="space-y-6 max-w-3xl mx-auto">
              {/* Featured Animated Vault Intro Stage */}
              <div className="relative rounded-2xl overflow-hidden border-2 border-cyan-500/40 bg-[#070e1c] shadow-[0_0_30px_rgba(6,182,212,0.25)] group">
                {/* The User's Vault GIF Displayed in Full Splendor */}
                <div className="relative h-56 sm:h-72 w-full overflow-hidden">
                  <img
                    src="/assets/aistudio/1797711235278_42964a02.gif"
                    alt="Siinqee Bank Vault Intro"
                    className="w-full h-full object-cover object-center filter brightness-[0.95]"
                  />

                  {/* Laser Scan HUD Overlay Line */}
                  <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent animate-scanLaser shadow-[0_0_15px_#00e5ff]" />

                  {/* Cyber Holographic HUD Overlays */}
                  <div className="absolute top-3 left-3 flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#070e1c]/85 border border-cyan-400/50 text-[10px] sm:text-xs font-mono font-bold text-cyan-300 backdrop-blur-md">
                    <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                    <span>VAULT-A: MULTI-POINT ELECTRONIC BOLTS</span>
                  </div>

                  <div className="absolute top-3 right-3 flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#070e1c]/85 border border-emerald-400/50 text-[10px] sm:text-xs font-mono font-bold text-emerald-300 backdrop-blur-md">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>DUAL CUSTODY READY</span>
                  </div>

                  {/* Bottom Vignette with Intro Call to Action */}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#070e1c] via-[#070e1c]/85 to-transparent p-4 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3">
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 flex items-center gap-1.5">
                        <Cpu className="w-3.5 h-3.5" />
                        <span>Centralized Cash Management Hub</span>
                      </div>
                      <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-0.5">
                        Siinqee Bank Enterprise Vault Station
                      </h2>
                    </div>

                    <div className="flex items-center gap-2.5 w-full sm:w-auto">
                      <button
                        onClick={() => setActiveTab('login')}
                        className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600 hover:from-cyan-400 hover:to-sky-400 text-slate-950 font-black text-xs sm:text-sm shadow-lg shadow-cyan-500/30 transition-transform active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Fingerprint className="w-4 h-4 text-slate-950" />
                        <span>Authenticate &amp; Enter</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3 Architecture Feature Cards Styled in Cyber Gunmetal & Laser Cyan */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="bg-[#070e1c]/80 border border-cyan-900/50 hover:border-cyan-500/50 rounded-xl p-4 space-y-2 transition shadow-xs group">
                  <div className="w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-400/30 flex items-center justify-center text-cyan-400 group-hover:scale-105 transition-transform">
                    <Vault className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-1">
                    <span>Dual Vault Books</span>
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Dedicated accounting for Conventional and Ihsan Islamic vaults with dual custody digital keys.
                  </p>
                </div>

                <div className="bg-[#070e1c]/80 border border-cyan-900/50 hover:border-cyan-500/50 rounded-xl p-4 space-y-2 transition shadow-xs group">
                  <div className="w-9 h-9 rounded-lg bg-sky-500/10 border border-sky-400/30 flex items-center justify-center text-sky-400 group-hover:scale-105 transition-transform">
                    <Users className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-1">
                    <span>Teller Denom Clearing</span>
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    12 ETB denominations split into bundles &amp; loose cash with dual digital signature verification.
                  </p>
                </div>

                <div className="bg-[#070e1c]/80 border border-cyan-900/50 hover:border-cyan-500/50 rounded-xl p-4 space-y-2 transition shadow-xs group">
                  <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-400/30 flex items-center justify-center text-amber-400 group-hover:scale-105 transition-transform">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-1">
                    <span>Instant GL Reconcile</span>
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Real-time comparison between Physical Vault Cash and Core Banking GL with Over/Short slips.
                  </p>
                </div>
              </div>

              {/* Quick Jump Bar */}
              <div className="bg-[#070e1c]/70 border border-cyan-900/50 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Info className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>Quick launch as authorized branch duty:</span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {roles.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => handleQuickDemoEnter(r.id as any)}
                      className="px-2.5 py-1 rounded-lg bg-[#0b1626] hover:bg-[#102038] border border-cyan-900/60 hover:border-cyan-400/50 text-xs font-bold text-slate-300 hover:text-cyan-300 transition cursor-pointer"
                    >
                      {r.title.split('/')[0]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* TAB 2: OPERATOR ROLE LOGIN & COLOR-MATCHED PIN PAD */
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 max-w-3xl mx-auto items-stretch">
              {/* Left Column: Role Selection (6 cols) */}
              <div className="md:col-span-6 space-y-3">
                <div className="flex justify-between items-center mb-1">
                  <h3 className="text-xs font-black uppercase text-cyan-400 tracking-wider flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    <span>1. Select Operator Duty</span>
                  </h3>
                  <span className="text-[10px] font-mono text-slate-500">Dual-Custody</span>
                </div>

                <div className="space-y-2">
                  {roles.map((role) => {
                    const Icon = role.icon;
                    const isSelected = selectedRole === role.id;
                    return (
                      <div
                        key={role.id}
                        onClick={() => {
                          setSelectedRole(role.id as any);
                          setPinError(null);
                        }}
                        className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                          isSelected
                            ? 'bg-gradient-to-r from-cyan-950/60 to-slate-900/90 border-cyan-400 text-white shadow-[0_0_15px_rgba(6,182,212,0.3)]'
                            : 'bg-[#070e1c]/80 border-cyan-950 text-slate-300 hover:border-cyan-800'
                        }`}
                      >
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? 'bg-cyan-500 text-slate-950 shadow-[0_0_10px_rgba(6,182,212,0.5)]'
                              : 'bg-[#0b1626] text-slate-400'
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold truncate text-white">{role.title}</span>
                            {isSelected && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0 ml-1" />
                            )}
                          </div>
                          <div className="text-[11px] font-semibold text-cyan-300/90 truncate">
                            {role.name}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">
                            {role.badge}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: High-Tech Security Verification & Cyber PIN Keypad */}
              <div className="md:col-span-6 bg-[#070e1c]/90 border border-cyan-500/40 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-[0_0_25px_rgba(6,182,212,0.15)] relative overflow-hidden">
                {/* Subtle Laser Grid Watermark */}
                <div className="absolute -right-10 -bottom-10 w-40 h-40 opacity-10 pointer-events-none">
                  <Vault className="w-full h-full text-cyan-400" />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <h3 className="text-xs font-black uppercase text-cyan-400 tracking-wider flex items-center gap-1.5">
                      <Fingerprint className="w-3.5 h-3.5 text-cyan-400" />
                      <span>2. Security Clearance</span>
                    </h3>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-mono uppercase bg-cyan-950 text-cyan-300 border border-cyan-500/30">
                      AES-256
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Authenticating: <strong className="text-cyan-300">{currentRoleObj.name}</strong>
                  </p>
                </div>

                {/* Laser Cyan PIN Display Dots */}
                <div className="space-y-2 py-1">
                  <div className="flex justify-center gap-3.5 py-2">
                    {[0, 1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className={`w-4 h-4 rounded-full border transition-all duration-200 ${
                          pin.length > i
                            ? 'bg-cyan-400 border-cyan-300 shadow-[0_0_15px_#00e5ff] scale-110'
                            : 'bg-[#091424] border-cyan-900/60'
                        }`}
                      />
                    ))}
                  </div>

                  {pinError ? (
                    <div className="text-[11px] text-red-400 text-center font-bold">
                      {pinError}
                    </div>
                  ) : (
                    <div className="text-[10px] text-slate-400 text-center font-mono">
                      Enter 4-digit security PIN (Default: 1234)
                    </div>
                  )}
                </div>

                {/* Cyber Numeric Keypad Matching the Vault Steel & Cyan Light */}
                <div className="grid grid-cols-3 gap-2 max-w-[240px] mx-auto w-full">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      disabled={isAuthenticating}
                      onClick={() => handleKeypadPress(digit)}
                      className="h-11 rounded-xl bg-[#0b1626] hover:bg-[#102238] active:bg-cyan-500/20 border border-cyan-900/60 hover:border-cyan-400 text-sm font-mono font-bold text-cyan-300 hover:text-white transition active:scale-95 cursor-pointer flex items-center justify-center hover:shadow-[0_0_12px_rgba(6,182,212,0.35)]"
                    >
                      {digit}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={isAuthenticating}
                    onClick={() => handleQuickDemoEnter(selectedRole)}
                    className="h-11 rounded-xl bg-cyan-950/70 hover:bg-cyan-900/80 border border-cyan-500/50 text-[10px] font-bold text-cyan-300 transition active:scale-95 cursor-pointer flex items-center justify-center leading-tight hover:shadow-[0_0_12px_rgba(6,182,212,0.35)]"
                    title="Bypass PIN for demo"
                  >
                    Demo
                  </button>
                  <button
                    type="button"
                    disabled={isAuthenticating}
                    onClick={() => handleKeypadPress('0')}
                    className="h-11 rounded-xl bg-[#0b1626] hover:bg-[#102238] active:bg-cyan-500/20 border border-cyan-900/60 hover:border-cyan-400 text-sm font-mono font-bold text-cyan-300 hover:text-white transition active:scale-95 cursor-pointer flex items-center justify-center hover:shadow-[0_0_12px_rgba(6,182,212,0.35)]"
                  >
                    0
                  </button>
                  <button
                    type="button"
                    disabled={isAuthenticating}
                    onClick={handleBackspace}
                    className="h-11 rounded-xl bg-[#0b1626] hover:bg-[#102238] border border-cyan-900/60 hover:border-cyan-400 text-xs font-bold text-slate-400 hover:text-white transition active:scale-95 cursor-pointer flex items-center justify-center"
                  >
                    &larr;
                  </button>
                </div>

                {/* Electric Cyan CTA Button */}
                <button
                  onClick={() => submitLogin()}
                  disabled={isAuthenticating}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600 hover:from-cyan-400 hover:to-sky-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-cyan-500/30 transition active:scale-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
                >
                  {isAuthenticating ? (
                    <>
                      <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                      <span>Unlocking Vault Session...</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-4 h-4" />
                      <span>Authorize &amp; Access Vault</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer info & copyright notice matching the theme */}
        <div className="px-6 py-3 bg-[#060b14] border-t border-cyan-950 flex flex-col sm:flex-row justify-between items-center text-[11px] text-slate-500 gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_#00e5ff]" />
            <span className="text-slate-400">Siinqee Bank (S.C) Enterprise Suite v8.2 &bull; Secure Vault Gateway</span>
          </div>
          <div className="font-bold text-amber-400/90">
            &copy; Ermi - All Rights Reserved
          </div>
        </div>
      </div>
    </div>
  );
};
