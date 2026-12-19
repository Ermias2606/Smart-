import React, { useState, useEffect, useRef } from 'react';
import {
  DenominationDef,
  DenomCounts,
  VaultCell,
  VaultData,
  TellerRecord,
  BranchConfig,
  FXRate,
  DayData,
  AuditEntry,
  DENOMINATIONS,
} from './types';
import { num, round2, formatETB, deepClone } from './utils/formatters';
import { gregorianToEthiopian } from './utils/ethiopianDate';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { BranchConfigModal } from './components/BranchConfigModal';
import { DailyTellerReportModal } from './components/DailyTellerReportModal';
import { CashHandoverModal } from './components/CashHandoverModal';
import { CashAdvanceDeliveryModal } from './components/CashAdvanceDeliveryModal';
import { BundleCalculatorModal } from './components/BundleCalculatorModal';
import { TellerDenomModal } from './components/TellerDenomModal';
import { SupervisorAuthModal } from './components/SupervisorAuthModal';
import { AddTellerModal } from './components/AddTellerModal';
import { FXRatesModal } from './components/FXRatesModal';
import { DiscrepancyMemoModal } from './components/DiscrepancyMemoModal';
import { EvacuationOrderModal } from './components/EvacuationOrderModal';
import { UnfitScheduleModal } from './components/UnfitScheduleModal';
import { LoginLandingModal } from './components/LoginLandingModal';

// Icons
import {
  BarChart3,
  Vault,
  Moon,
  Users,
  FolderSync,
  Globe2,
  ShieldCheck,
  History,
  Settings,
  Download,
  Upload,
  Printer,
  Plus,
  RefreshCw,
  Calculator,
  Lock,
  Unlock,
  AlertTriangle,
  CheckCircle2,
  FileText,
  FileSpreadsheet,
  Search,
  Filter,
  ArrowRight,
  Menu,
  X,
  LogOut,
  Sparkles,
} from 'lucide-react';

import { Chart as ChartJS, registerables } from 'chart.js';
import qrcode from 'qrcode-generator';

ChartJS.register(...registerables);

// Default initial branch settings
const DEFAULT_CONFIG: BranchConfig = {
  branchName: 'Finfinnee Main Branch',
  branchCode: '1010',
  district: 'Central Finfinnee',
  insuranceLimit: 12000000,
  cashierName: 'Chala Gemechu',
  scsoName: 'Ayantu Tolosa (SCSO-CASH)',
  managerName: 'Senaida Berhanu',
  managerPin: '1234',
  logoUrl: '/src/assets/images/siinqee_gold_emblem_1797709928640.jpg',
};

const DEFAULT_FX_RATES: Record<string, FXRate> = {
  USD: { name: 'US Dollar', rate: 125.5 },
  EUR: { name: 'Euro', rate: 136.2 },
  GBP: { name: 'British Pound', rate: 162.8 },
  SAR: { name: 'Saudi Riyal', rate: 33.4 },
  AED: { name: 'UAE Dirham', rate: 34.15 },
  CAD: { name: 'Canadian Dollar', rate: 91.3 },
};

function createBlankVault(): VaultData {
  const v: VaultData = { bun: {}, pet: {}, totals: { p: 0, w: 0, l: 0, b: 0 } };
  DENOMINATIONS.forEach((d) => {
    v.bun[d.id] = { p: 0, w: 0, l: 0, b: 0 };
    v.pet[d.id] = { p: 0, w: 0, l: 0, b: 0 };
  });
  return v;
}

function createBlankDenomMap(): Record<string, DenomCounts> {
  const m: Record<string, DenomCounts> = {};
  DENOMINATIONS.forEach((d) => {
    m[d.id] = { bundles: 0, bricks: 0, loose: 0 };
  });
  return m;
}

function calculateVaultTotals(vaultData: VaultData): void {
  const gr: VaultCell = { p: 0, w: 0, l: 0, b: 0 };
  const subBun: VaultCell = { p: 0, w: 0, l: 0, b: 0 };
  const subPet: VaultCell = { p: 0, w: 0, l: 0, b: 0 };

  Object.values(vaultData.bun).forEach((r) => {
    subBun.p = round2(subBun.p + (r.p || 0));
    subBun.w = round2(subBun.w + (r.w || 0));
    subBun.l = round2(subBun.l + (r.l || 0));
    subBun.b = round2(subBun.b + (r.b || 0));
  });

  Object.values(vaultData.pet).forEach((r) => {
    subPet.p = round2(subPet.p + (r.p || 0));
    subPet.w = round2(subPet.w + (r.w || 0));
    subPet.l = round2(subPet.l + (r.l || 0));
    subPet.b = round2(subPet.b + (r.b || 0));
  });

  vaultData.bun_totals = subBun;
  vaultData.pet_totals = subPet;

  gr.p = round2(subBun.p + subPet.p);
  gr.w = round2(subBun.w + subPet.w);
  gr.l = round2(subBun.l + subPet.l);
  gr.b = round2(subBun.b + subPet.b);
  vaultData.totals = gr;
}

function createBlankDay(): DayData {
  const blankFX: Record<string, number> = {};
  Object.keys(DEFAULT_FX_RATES).forEach((c) => {
    blankFX[c] = 0;
  });

  const blankUnfit: Record<string, { fit: number; counter: number; unfit: number }> = {};
  DENOMINATIONS.forEach((d) => {
    blankUnfit[d.id] = { fit: 0, counter: 0, unfit: 0 };
  });

  const conv = createBlankVault();
  const ihsan = createBlankVault();
  calculateVaultTotals(conv);
  calculateVaultTotals(ihsan);

  return {
    locked: false,
    authorizedBy: '',
    gl: { debit: 0, credit: 0 },
    conv,
    ihsan,
    vaultMeta: {
      conv: { verified: false, syncedToGrand: false, verifiedAt: '', verifiedBy: '', dirty: false },
      ihsan: { verified: false, syncedToGrand: false, verifiedAt: '', verifiedBy: '', dirty: false },
    },
    grandSynced: {
      conv: deepClone(conv),
      ihsan: deepClone(ihsan),
    },
    tellers: [
      {
        type: 'TELLER',
        id: 'TLR-01',
        name: 'Abebe Bikila',
        vault: 'conv',
        advance: 250000,
        deposits: 480000,
        withdrawals: 310000,
        turnin: 420000,
        advanceDenoms: {
          '200': { bundles: 1, bricks: 2, loose: 50 },
          '100': { bundles: 0, bricks: 0, loose: 0 },
        },
        turninDenoms: {
          '200': { bundles: 2, bricks: 1, loose: 0 },
          '100': { bundles: 0, bricks: 0, loose: 0 },
        },
        verified: true,
        syncedToVault: true,
        needsResync: false,
        syncedAt: '09:30 AM',
        syncedVault: 'conv',
        syncedPayload: null,
        notes: 'Morning vault advance cleared',
      },
      {
        type: 'ATM',
        id: 'ATM-01',
        name: 'Lobby ATM Terminal',
        vault: 'conv',
        advance: 800000,
        deposits: 0,
        withdrawals: 0,
        turnin: 800000,
        advanceDenoms: {
          '200': { bundles: 4, bricks: 0, loose: 0 },
        },
        turninDenoms: {
          '200': { bundles: 4, bricks: 0, loose: 0 },
        },
        verified: true,
        syncedToVault: true,
        needsResync: false,
        syncedAt: '10:00 AM',
        syncedVault: 'conv',
        syncedPayload: null,
        notes: 'Cassette reload verified',
      },
      {
        type: 'TELLER',
        id: 'TLR-02',
        name: 'Fatuma Roba',
        vault: 'ihsan',
        advance: 150000,
        deposits: 320000,
        withdrawals: 190000,
        turnin: 280000,
        advanceDenoms: {
          '200': { bundles: 0, bricks: 7, loose: 50 },
        },
        turninDenoms: {
          '200': { bundles: 1, bricks: 4, loose: 0 },
        },
        verified: true,
        syncedToVault: true,
        needsResync: false,
        syncedAt: '11:15 AM',
        syncedVault: 'ihsan',
        syncedPayload: null,
        notes: 'Ihsan Islamic teller window',
      },
    ],
    fx: blankFX,
    unfit: blankUnfit,
  };
}

export default function App() {
  const [showLanding, setShowLanding] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [currentView, setCurrentView] = useState<'home' | 'conv' | 'ihsan' | 'teller' | 'unfit' | 'fx' | 'audit' | 'history'>('home');
  const [currentOperator, setCurrentOperator] = useState<{ role: string; name: string }>(() => {
    try {
      const saved = localStorage.getItem('siinqee_active_operator');
      if (saved) return JSON.parse(saved);
    } catch {}
    return { role: 'Branch Manager', name: 'Gemechu Tadesse' };
  });

  // Today Date
  const [currentDate, setCurrentDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });

  // Persistent System State
  const [config, setConfig] = useState<BranchConfig>(() => {
    try {
      const saved = localStorage.getItem('siinqee_v8_cfg');
      return saved ? { ...DEFAULT_CONFIG, ...JSON.parse(saved) } : DEFAULT_CONFIG;
    } catch {
      return DEFAULT_CONFIG;
    }
  });

  const [fxRates, setFxRates] = useState<Record<string, FXRate>>(() => {
    try {
      const saved = localStorage.getItem('siinqee_v8_fx_rates');
      return saved ? JSON.parse(saved) : DEFAULT_FX_RATES;
    } catch {
      return DEFAULT_FX_RATES;
    }
  });

  const [db, setDb] = useState<Record<string, DayData>>(() => {
    try {
      const saved = localStorage.getItem('siinqee_v8_db');
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed;
      }
    } catch {
      // fallback
    }
    const initialDay = createBlankDay();
    return { [new Date().toISOString().split('T')[0]]: initialDay };
  });

  const [auditLog, setAuditLog] = useState<AuditEntry[]>(() => {
    try {
      const saved = localStorage.getItem('siinqee_v8_audit');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Modals state
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [showDailyReportModal, setShowDailyReportModal] = useState(false);
  const [showHandoverModal, setShowHandoverModal] = useState(false);
  const [selectedHandoverTellerIdx, setSelectedHandoverTellerIdx] = useState(0);
  const [showAdvanceModal, setShowAdvanceModal] = useState(false);
  const [selectedAdvanceTellerIdx, setSelectedAdvanceTellerIdx] = useState(0);
  const [showBundleCalcModal, setShowBundleCalcModal] = useState(false);
  const [showTellerDenomModal, setShowTellerDenomModal] = useState(false);
  const [selectedDenomTellerIdx, setSelectedDenomTellerIdx] = useState(0);
  const [denomModalTab, setDenomModalTab] = useState<'advance' | 'turnin'>('advance');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showAddTellerModal, setShowAddTellerModal] = useState(false);
  const [editingTellerIdx, setEditingTellerIdx] = useState<number | undefined>(undefined);
  const [showFXModal, setShowFXModal] = useState(false);
  const [showDiscrepancyModal, setShowDiscrepancyModal] = useState(false);
  const [showEvacuationModal, setShowEvacuationModal] = useState(false);
  const [showUnfitScheduleModal, setShowUnfitScheduleModal] = useState(false);

  // Teller filters
  const [tellerTypeFilter, setTellerTypeFilter] = useState<'ALL' | 'TELLER' | 'ATM'>('ALL');
  const [tellerVaultFilter, setTellerVaultFilter] = useState<'ALL' | 'conv' | 'ihsan'>('ALL');
  const [tellerSearchQuery, setTellerSearchQuery] = useState('');

  // Charts references
  const donutCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const trendCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const donutChartInstance = useRef<ChartJS | null>(null);
  const trendChartInstance = useRef<ChartJS | null>(null);

  // QR Code container ref
  const cs4QrRef = useRef<HTMLDivElement | null>(null);

  // Save changes to localStorage
  useEffect(() => {
    localStorage.setItem('siinqee_v8_cfg', JSON.stringify(config));
  }, [config]);

  useEffect(() => {
    localStorage.setItem('siinqee_v8_fx_rates', JSON.stringify(fxRates));
  }, [fxRates]);

  useEffect(() => {
    localStorage.setItem('siinqee_v8_db', JSON.stringify(db));
  }, [db]);

  useEffect(() => {
    localStorage.setItem('siinqee_v8_audit', JSON.stringify(auditLog));
  }, [auditLog]);

  // Ensure current date exists in db
  useEffect(() => {
    if (!db[currentDate]) {
      setDb((prev) => {
        const newDay = createBlankDay();
        // Carry forward previous locked day if possible
        const pastDates = Object.keys(prev)
          .filter((d) => d < currentDate && prev[d].locked)
          .sort((a, b) => b.localeCompare(a));
        if (pastDates.length > 0) {
          const lastDay = prev[pastDates[0]];
          ['conv', 'ihsan'].forEach((vKey) => {
            const vault = vKey as 'conv' | 'ihsan';
            ['bun', 'pet'].forEach((sec) => {
              const s = sec as 'bun' | 'pet';
              DENOMINATIONS.forEach((d) => {
                const oldBal = lastDay[vault][s][d.id]?.b || 0;
                newDay[vault][s][d.id].p = oldBal;
                newDay[vault][s][d.id].b = oldBal;
              });
            });
            calculateVaultTotals(newDay[vault]);
            newDay.grandSynced[vault] = deepClone(newDay[vault]);
          });
        }
        return { ...prev, [currentDate]: newDay };
      });
    }
  }, [currentDate, db]);

  const currentDayData = db[currentDate] || createBlankDay();

  // Audit logging helper
  const addAuditLog = (scope: string, action: string, oldVal: any, newVal: any) => {
    const entry: AuditEntry = {
      timestamp: new Date().toLocaleTimeString(),
      user: config.cashierName,
      scope,
      action,
      oldVal: typeof oldVal === 'number' ? formatETB(oldVal) : String(oldVal),
      newVal: typeof newVal === 'number' ? formatETB(newVal) : String(newVal),
    };
    setAuditLog((prev) => [entry, ...prev.slice(0, 250)]);
  };

  // Helper to calculate totals on current day's vaults
  const convLive = currentDayData.conv;
  const ihsanLive = currentDayData.ihsan;
  const convSynced = currentDayData.grandSynced?.conv || convLive;
  const ihsanSynced = currentDayData.grandSynced?.ihsan || ihsanLive;

  calculateVaultTotals(convLive);
  calculateVaultTotals(ihsanLive);
  calculateVaultTotals(convSynced);
  calculateVaultTotals(ihsanSynced);

  // FX Desk Total in ETB
  const calculateFXTotalETB = () => {
    let tot = 0;
    const fxData = currentDayData.fx || {};
    Object.keys(fxRates).forEach((code) => {
      const bal = fxData[code] || 0;
      const rate = fxRates[code]?.rate || 1;
      tot += bal * rate;
    });
    return round2(tot);
  };

  const fxTotalETB = calculateFXTotalETB();
  const convSyncedBal = convSynced.totals.b || 0;
  const ihsanSyncedBal = ihsanSynced.totals.b || 0;
  const grandVaultTotalETB = round2(convSyncedBal + ihsanSyncedBal);
  const grandTotalWithFX = round2(grandVaultTotalETB + fxTotalETB);

  // Teller Totals & GL Net
  let tellerTotalDeposits = 0;
  let tellerTotalWithdrawals = 0;
  let tellerTotalAdvance = 0;
  let tellerTotalTurnin = 0;
  let pendingTillCash = 0;

  (currentDayData.tellers || []).forEach((t) => {
    const adv = t.advance || 0;
    const dep = t.deposits || 0;
    const wdr = t.withdrawals || 0;
    const tin = t.turnin || 0;
    const exp = round2(adv + dep - wdr);

    tellerTotalAdvance = round2(tellerTotalAdvance + adv);
    tellerTotalDeposits = round2(tellerTotalDeposits + dep);
    tellerTotalWithdrawals = round2(tellerTotalWithdrawals + wdr);
    tellerTotalTurnin = round2(tellerTotalTurnin + tin);
    pendingTillCash = round2(pendingTillCash + (exp - tin));
  });

  const netTellerCashFlow = round2(tellerTotalDeposits - tellerTotalWithdrawals);
  const prevOpeningConsolidated = round2((convSynced.totals?.p || 0) + (ihsanSynced.totals?.p || 0));
  const glClosingBalance = round2(
    prevOpeningConsolidated +
      tellerTotalDeposits -
      tellerTotalWithdrawals +
      (currentDayData.gl?.debit || 0) -
      (currentDayData.gl?.credit || 0)
  );
  const glDiscrepancyVariance = round2(grandVaultTotalETB - glClosingBalance);

  // Insurance limit check
  const isLimitExceeded = grandVaultTotalETB > config.insuranceLimit;
  const excessHolding = round2(grandVaultTotalETB - config.insuranceLimit);

  // Render Dashboard Charts
  useEffect(() => {
    if (currentView !== 'home' || showLanding) return;

    if (donutCanvasRef.current) {
      if (donutChartInstance.current) {
        donutChartInstance.current.destroy();
      }
      const ctx = donutCanvasRef.current.getContext('2d');
      if (ctx) {
        donutChartInstance.current = new ChartJS(ctx, {
          type: 'doughnut',
          data: {
            labels: ['Conventional Vault', 'Ihsan Islamic Vault', 'FX Desk (ETB Eq)'],
            datasets: [
              {
                data: [convSyncedBal, ihsanSyncedBal, fxTotalETB],
                backgroundColor: ['#d97706', '#059669', '#2563eb'],
                borderWidth: 0,
                hoverOffset: 6,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: 'bottom',
                labels: { boxWidth: 12, font: { size: 11, weight: 'bold' } },
              },
            },
            cutout: '68%',
          },
        });
      }
    }

    if (trendCanvasRef.current) {
      if (trendChartInstance.current) {
        trendChartInstance.current.destroy();
      }
      const ctx2 = trendCanvasRef.current.getContext('2d');
      if (ctx2) {
        const dates = Object.keys(db)
          .sort((a, b) => a.localeCompare(b))
          .slice(-7);
        const labels = dates.map((d) => d.slice(5));
        const dataValues = dates.map((d) => {
          const day = db[d];
          const c = day?.grandSynced?.conv?.totals?.b ?? day?.conv?.totals?.b ?? 0;
          const i = day?.grandSynced?.ihsan?.totals?.b ?? day?.ihsan?.totals?.b ?? 0;
          return round2(c + i);
        });

        trendChartInstance.current = new ChartJS(ctx2, {
          type: 'bar',
          data: {
            labels,
            datasets: [
              {
                label: 'Verified Cash Position (ETB)',
                data: dataValues,
                backgroundColor: '#0f172a',
                borderRadius: 4,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              y: { beginAtZero: true, grid: { display: false } },
              x: { grid: { display: false } },
            },
            plugins: {
              legend: { display: false },
            },
          },
        });
      }
    }

    return () => {
      if (donutChartInstance.current) donutChartInstance.current.destroy();
      if (trendChartInstance.current) trendChartInstance.current.destroy();
    };
  }, [currentView, showLanding, convSyncedBal, ihsanSyncedBal, fxTotalETB, db]);

  // Render QR Code in CS-4 View
  useEffect(() => {
    if ((currentView === 'conv' || currentView === 'ihsan') && cs4QrRef.current) {
      cs4QrRef.current.innerHTML = '';
      try {
        const qr = qrcode(4, 'L');
        const targetVault = currentView;
        const totalBal = currentDayData[targetVault]?.totals?.b || 0;
        const qrContent = `SIINQEE|BRANCH:${config.branchCode}|DATE:${currentDate}|VAULT:${targetVault.toUpperCase()}|BALANCE:${totalBal}`;
        qr.addData(qrContent);
        qr.make();
        cs4QrRef.current.innerHTML = qr.createImgTag(3);
      } catch {
        // ignore
      }
    }
  }, [currentView, currentDate, currentDayData, config.branchCode]);

  // Vault cell update
  const handleVaultCellEdit = (
    vaultKey: 'conv' | 'ihsan',
    sec: 'bun' | 'pet',
    denomId: string,
    col: 'p' | 'w' | 'l',
    val: string
  ) => {
    if (currentDayData.locked) return;

    setDb((prev) => {
      const day = deepClone(prev[currentDate] || createBlankDay());
      const oldVal = day[vaultKey][sec][denomId][col] || 0;
      const newVal = num(val);

      if (oldVal !== newVal) {
        addAuditLog(`${vaultKey.toUpperCase()}:${denomId}:${col.toUpperCase()}`, 'EDIT_CELL', oldVal, newVal);
        day.vaultMeta[vaultKey].verified = false;
        day.vaultMeta[vaultKey].syncedToGrand = false;
        day.vaultMeta[vaultKey].dirty = true;
      }

      day[vaultKey][sec][denomId][col] = newVal;
      const r = day[vaultKey][sec][denomId];
      r.b = round2(r.p - r.w + r.l);
      calculateVaultTotals(day[vaultKey]);

      return { ...prev, [currentDate]: day };
    });
  };

  // Verify and sync vault to grand total
  const verifyAndSyncVaultToGrand = (vaultKey: 'conv' | 'ihsan', silent = false) => {
    const day = currentDayData;
    calculateVaultTotals(day[vaultKey]);

    const oldGrand = day.grandSynced[vaultKey]?.totals?.b || 0;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setDb((prev) => {
      const updatedDay = deepClone(prev[currentDate]);
      updatedDay.grandSynced[vaultKey] = deepClone(updatedDay[vaultKey]);
      calculateVaultTotals(updatedDay.grandSynced[vaultKey]);
      updatedDay.vaultMeta[vaultKey] = {
        verified: true,
        syncedToGrand: true,
        verifiedAt: nowTime,
        verifiedBy: config.managerName || config.cashierName,
        dirty: false,
      };
      return { ...prev, [currentDate]: updatedDay };
    });

    addAuditLog(`${vaultKey.toUpperCase()}:VAULT`, 'VERIFY_SYNC_GRAND', oldGrand, day[vaultKey].totals.b);

    if (!silent) {
      alert(`✅ ${vaultKey === 'conv' ? 'Conventional' : 'Ihsan Islamic'} Vault verified and synced to Grand Total Consolidated (Verified Balance: ETB ${formatETB(day[vaultKey].totals.b)}).`);
    }
  };

  const verifyAndSyncAllVaultsToGrand = () => {
    verifyAndSyncVaultToGrand('conv', true);
    verifyAndSyncVaultToGrand('ihsan', true);
    alert('✅ Both Conventional and Ihsan Islamic Vaults verified and synced to Grand Total Consolidated.');
  };

  // Teller Operations
  const handleUpdateTellerAmount = (index: number, field: 'advance' | 'deposits' | 'withdrawals' | 'turnin', val: string) => {
    if (currentDayData.locked) return;
    const numVal = Math.max(0, num(val));

    setDb((prev) => {
      const day = deepClone(prev[currentDate]);
      const t = day.tellers[index];
      if (!t) return prev;

      const old = t[field] || 0;
      t[field] = numVal;

      if (old !== numVal) {
        t.verified = false;
        if (t.syncedToVault) t.needsResync = true;
        addAuditLog(`TELLER:${t.id}:${field.toUpperCase()}`, 'UPDATE_TILL', old, numVal);
      }
      return { ...prev, [currentDate]: day };
    });
  };

  const handleToggleVerifyTeller = (index: number) => {
    if (currentDayData.locked) {
      alert('Day is locked.');
      return;
    }

    const t = currentDayData.tellers[index];
    if (!t) return;

    setDb((prev) => {
      const day = deepClone(prev[currentDate]);
      const target = day.tellers[index];
      target.verified = !target.verified;
      addAuditLog(`TELLER:${target.id}`, target.verified ? 'VERIFY_TELLER' : 'UNVERIFY_TELLER', !target.verified, target.verified);
      return { ...prev, [currentDate]: day };
    });
  };

  const syncSingleTellerToVault = (index: number, silent = false) => {
    if (currentDayData.locked) {
      if (!silent) alert('Day is locked.');
      return;
    }
    const t = currentDayData.tellers[index];
    if (!t) return;

    const targetVault = t.vault === 'ihsan' ? 'ihsan' : 'conv';

    setDb((prev) => {
      const day = deepClone(prev[currentDate]);
      const teller = day.tellers[index];

      // Reverse prior payload if any
      if (teller.syncedPayload) {
        const oldV = (teller.syncedPayload.vault === 'ihsan' ? 'ihsan' : 'conv') as 'conv' | 'ihsan';
        const pl = teller.syncedPayload;
        (['bun', 'pet'] as const).forEach((sec) => {
          DENOMINATIONS.forEach((d) => {
            const row = day[oldV][sec][d.id];
            const delta = pl[sec]?.[d.id];
            if (row && delta) {
              row.w = Math.max(0, round2(row.w - (delta.w || 0)));
              row.l = Math.max(0, round2(row.l - (delta.l || 0)));
              row.b = round2(row.p - row.w + row.l);
            }
          });
        });
        calculateVaultTotals(day[oldV]);
        day.vaultMeta[oldV].verified = false;
        day.vaultMeta[oldV].syncedToGrand = false;
        day.vaultMeta[oldV].dirty = true;
      }

      // Build new payload from exact denominations
      const newPayload: any = { vault: targetVault, bun: {}, pet: {} };
      DENOMINATIONS.forEach((d) => {
        newPayload.bun[d.id] = { w: 0, l: 0 };
        newPayload.pet[d.id] = { w: 0, l: 0 };
      });

      // Advance routes to 'w' (withdrawal from vault to teller)
      DENOMINATIONS.forEach((d) => {
        const advEntry = teller.advanceDenoms?.[d.id] || { bundles: 0, bricks: 0, loose: 0 };
        const bAmt = round2(advEntry.bundles * 1000 * d.val);
        const pAmt = round2(((advEntry.bricks * 100) + advEntry.loose) * d.val);
        newPayload.bun[d.id].w = bAmt;
        newPayload.pet[d.id].w = pAmt;

        const retEntry = teller.turninDenoms?.[d.id] || { bundles: 0, bricks: 0, loose: 0 };
        const retBAmt = round2(retEntry.bundles * 1000 * d.val);
        const retPAmt = round2(((retEntry.bricks * 100) + retEntry.loose) * d.val);
        newPayload.bun[d.id].l = retBAmt;
        newPayload.pet[d.id].l = retPAmt;
      });

      // Apply to target vault
      (['bun', 'pet'] as const).forEach((sec) => {
        DENOMINATIONS.forEach((d) => {
          const row = day[targetVault][sec][d.id];
          const delta = newPayload[sec][d.id];
          if (row && delta) {
            row.w = Math.max(0, round2(row.w + delta.w));
            row.l = Math.max(0, round2(row.l + delta.l));
            row.b = round2(row.p - row.w + row.l);
          }
        });
      });

      calculateVaultTotals(day[targetVault]);
      day.vaultMeta[targetVault].verified = false;
      day.vaultMeta[targetVault].syncedToGrand = false;
      day.vaultMeta[targetVault].dirty = true;

      teller.syncedToVault = true;
      teller.needsResync = false;
      teller.syncedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      teller.syncedVault = targetVault;
      teller.syncedPayload = newPayload;
      teller.verified = true;

      addAuditLog(`TELLER:${teller.id}->${targetVault.toUpperCase()}`, 'SYNC_TELLER', teller.advance, teller.turnin);

      return { ...prev, [currentDate]: day };
    });

    if (!silent) {
      alert(`✅ ${t.id} (${t.name}) synced to ${targetVault.toUpperCase()} Vault. Please verify the Vault Sheet to push figures to Grand Total.`);
    }
  };

  const handleUnsyncTeller = (index: number) => {
    if (currentDayData.locked) {
      alert('Day is locked.');
      return;
    }
    const t = currentDayData.tellers[index];
    if (!t || !t.syncedPayload) return;

    if (!confirm(`Reverse vault sync for ${t.id} (${t.name})?`)) return;

    const oldV = (t.syncedPayload.vault === 'ihsan' ? 'ihsan' : 'conv') as 'conv' | 'ihsan';

    setDb((prev) => {
      const day = deepClone(prev[currentDate]);
      const teller = day.tellers[index];
      const pl = teller.syncedPayload;

      (['bun', 'pet'] as const).forEach((sec) => {
        DENOMINATIONS.forEach((d) => {
          const row = day[oldV][sec][d.id];
          const delta = pl[sec]?.[d.id];
          if (row && delta) {
            row.w = Math.max(0, round2(row.w - (delta.w || 0)));
            row.l = Math.max(0, round2(row.l - (delta.l || 0)));
            row.b = round2(row.p - row.w + row.l);
          }
        });
      });

      calculateVaultTotals(day[oldV]);
      day.vaultMeta[oldV].verified = false;
      day.vaultMeta[oldV].syncedToGrand = false;
      day.vaultMeta[oldV].dirty = true;

      teller.syncedToVault = false;
      teller.needsResync = false;
      teller.syncedAt = '';
      teller.syncedVault = '';
      teller.syncedPayload = null;

      addAuditLog(`TELLER:${teller.id}->${oldV.toUpperCase()}`, 'UNSYNC_TELLER', teller.turnin, 0);
      return { ...prev, [currentDate]: day };
    });
  };

  const handleSyncAllVerifiedTellers = () => {
    if (currentDayData.locked) {
      alert('Day is locked.');
      return;
    }
    let count = 0;
    (currentDayData.tellers || []).forEach((t, idx) => {
      if (t.verified && (!t.syncedToVault || t.needsResync)) {
        syncSingleTellerToVault(idx, true);
        count++;
      }
    });
    alert(count > 0 ? `✅ Synced ${count} verified terminals to their respective vaults.` : 'No pending verified terminals found.');
  };

  const handleRemoveTeller = (index: number) => {
    if (currentDayData.locked) {
      alert('Day is locked.');
      return;
    }
    const t = currentDayData.tellers[index];
    if (!confirm(`Delete record for ${t.id} (${t.name})?`)) return;

    if (t.syncedPayload) {
      handleUnsyncTeller(index);
    }

    setDb((prev) => {
      const day = deepClone(prev[currentDate]);
      day.tellers.splice(index, 1);
      addAuditLog(`TELLER:${t.id}`, 'DELETE_TELLER', t.turnin, 0);
      return { ...prev, [currentDate]: day };
    });
  };

  const handleSaveTellerRecord = (record: Partial<TellerRecord>, index?: number) => {
    setDb((prev) => {
      const day = deepClone(prev[currentDate]);
      if (typeof index === 'number' && day.tellers[index]) {
        const existing = day.tellers[index];
        Object.assign(existing, record);
        existing.verified = false;
        if (existing.syncedToVault) existing.needsResync = true;
        addAuditLog(`TELLER:${existing.id}`, 'EDIT_TELLER', 0, existing.turnin);
      } else {
        const newRecord: TellerRecord = {
          type: record.type || 'TELLER',
          id: record.id || 'TLR-NEW',
          name: record.name || 'New Teller',
          vault: record.vault || 'conv',
          advance: record.advance || 0,
          deposits: record.deposits || 0,
          withdrawals: record.withdrawals || 0,
          turnin: record.turnin || 0,
          advanceDenoms: createBlankDenomMap(),
          turninDenoms: createBlankDenomMap(),
          verified: false,
          syncedToVault: false,
          needsResync: false,
          syncedAt: '',
          syncedVault: '',
          syncedPayload: null,
          notes: record.notes || '',
        };
        day.tellers.push(newRecord);
        addAuditLog(`TELLER:${newRecord.id}`, 'ADD_TELLER', 0, newRecord.advance);
      }
      return { ...prev, [currentDate]: day };
    });
  };

  const handleSaveExactDenoms = (
    index: number,
    advDenoms: Record<string, DenomCounts>,
    retDenoms: Record<string, DenomCounts>,
    advTot: number,
    retTot: number
  ) => {
    setDb((prev) => {
      const day = deepClone(prev[currentDate]);
      const t = day.tellers[index];
      if (!t) return prev;
      t.advanceDenoms = advDenoms;
      t.turninDenoms = retDenoms;
      t.advance = advTot;
      t.turnin = retTot;
      t.verified = false;
      if (t.syncedToVault) t.needsResync = true;
      addAuditLog(`TELLER:${t.id}:DENOMS`, 'SAVE_DENOMS', advTot, retTot);
      return { ...prev, [currentDate]: day };
    });
  };

  const handleUpdateSignatures = (index: number, tellerSig: string, scsoSig: string) => {
    setDb((prev) => {
      const day = deepClone(prev[currentDate]);
      const t = day.tellers[index];
      if (!t) return prev;
      t.tellerSignature = tellerSig;
      t.scsoSignature = scsoSig;
      t.signedAt = new Date().toLocaleString();
      addAuditLog(`TELLER:${t.id}:SIG`, 'SIGN_HANDOVER', 0, 1);
      return { ...prev, [currentDate]: day };
    });
  };

  const handleUpdateAdvanceSignatures = (index: number, tellerSig: string, scsoSig: string) => {
    setDb((prev) => {
      const day = deepClone(prev[currentDate]);
      const t = day.tellers[index];
      if (!t) return prev;
      t.advanceTellerSignature = tellerSig;
      t.advanceScsoSignature = scsoSig;
      t.advanceDeliveredAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      addAuditLog(`TELLER:${t.id}:ADV_SIG`, 'SIGN_ADVANCE_DELIVERY', 0, t.advance);
      return { ...prev, [currentDate]: day };
    });
  };

  const handleApplyBundleCounter = (
    denomId: string,
    col: 'p' | 'w' | 'l',
    mode: 'replace' | 'add',
    bTot: number,
    pTot: number
  ) => {
    const targetVault = currentView === 'ihsan' ? 'ihsan' : 'conv';
    setDb((prev) => {
      const day = deepClone(prev[currentDate]);
      const v = day[targetVault];

      if (bTot > 0) {
        const row = v.bun[denomId];
        const oldVal = row[col] || 0;
        row[col] = mode === 'add' ? round2(oldVal + bTot) : bTot;
        row.b = round2(row.p - row.w + row.l);
        addAuditLog(`${targetVault.toUpperCase()}:BUN:${denomId}:${col.toUpperCase()}`, 'BUNDLE_ROUTER', oldVal, row[col]);
      }

      if (pTot > 0) {
        const row2 = v.pet[denomId];
        const oldVal2 = row2[col] || 0;
        row2[col] = mode === 'add' ? round2(oldVal2 + pTot) : pTot;
        row2.b = round2(row2.p - row2.w + row2.l);
        addAuditLog(`${targetVault.toUpperCase()}:PET:${denomId}:${col.toUpperCase()}`, 'PETTY_ROUTER', oldVal2, row2[col]);
      }

      calculateVaultTotals(v);
      day.vaultMeta[targetVault].verified = false;
      day.vaultMeta[targetVault].syncedToGrand = false;
      day.vaultMeta[targetVault].dirty = true;
      return { ...prev, [currentDate]: day };
    });
  };

  const handleExportVaultCSV = (vaultKey: 'conv' | 'ihsan') => {
    const v = currentDayData[vaultKey];
    const ethDateStr = gregorianToEthiopian(currentDate);
    const csvLines = [
      `"SIINQEE BANK (S.C) - ${vaultKey.toUpperCase()} VAULT RECONCILIATION SHEET (FORM CS-4)"`,
      `"Branch:","${config.branchName} (${config.branchCode})"`,
      `"District:","${config.district}"`,
      `"Date:","${currentDate} (${ethDateStr})"`,
      '',
      `"Denomination (ETB)","Previous (Opening)","Withdrawal (To Teller)","Loading (From Teller)","Balance"`,
      '"1. BUNDLE / RESERVE CASH"',
      ...DENOMINATIONS.map((d) => {
        const r = v.bun[d.id] || { p: 0, w: 0, l: 0, b: 0 };
        return `"ETB ${d.l}",${r.p},${r.w},${r.l},${r.b}`;
      }),
      `"SUBTOTAL BUNDLES",${v.bun_totals?.p || 0},${v.bun_totals?.w || 0},${v.bun_totals?.l || 0},${v.bun_totals?.b || 0}`,
      '',
      '"2. LOOSE & PETTY CASH"',
      ...DENOMINATIONS.map((d) => {
        const r = v.pet[d.id] || { p: 0, w: 0, l: 0, b: 0 };
        return `"ETB ${d.l}",${r.p},${r.w},${r.l},${r.b}`;
      }),
      `"SUBTOTAL LOOSE",${v.pet_totals?.p || 0},${v.pet_totals?.w || 0},${v.pet_totals?.l || 0},${v.pet_totals?.b || 0}`,
      '',
      `"GRAND TOTAL VAULT COUNT",${v.totals?.p || 0},${v.totals?.w || 0},${v.totals?.l || 0},${v.totals?.b || 0}`,
    ];

    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `Siinqee_${vaultKey.toUpperCase()}_CS4_${currentDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportConsolidatedCSV = () => {
    const ethDateStr = gregorianToEthiopian(currentDate);
    const csvLines = [
      `"SIINQEE BANK (S.C) / BAANKII SIINQEE - CONSOLIDATED GRAND TOTAL CASH POSITION & GL RECONCILIATION"`,
      `"Branch:","${config.branchName} (${config.branchCode})"`,
      `"District:","${config.district}"`,
      `"Date:","${currentDate} (${ethDateStr})"`,
      `"Approved Vault Limit:","ETB ${formatETB(config.insuranceLimit)}"`,
      '',
      `"Denomination (ETB)","Previous (Opening)","Withdrawal (To Teller)","Loading (From Teller)","Balance (Reserve+Ret)"`,
      '"1. BUNDLE / RESERVE CASH"',
      ...DENOMINATIONS.map((d) => {
        const p = (convSynced.bun[d.id]?.p || 0) + (ihsanSynced.bun[d.id]?.p || 0);
        const w = (convSynced.bun[d.id]?.w || 0) + (ihsanSynced.bun[d.id]?.w || 0);
        const l = (convSynced.bun[d.id]?.l || 0) + (ihsanSynced.bun[d.id]?.l || 0);
        const b = (convSynced.bun[d.id]?.b || 0) + (ihsanSynced.bun[d.id]?.b || 0);
        return `"ETB ${d.l}",${p},${w},${l},${b}`;
      }),
      `"SUBTOTAL BUNDLES",${(convSynced.bun_totals?.p || 0) + (ihsanSynced.bun_totals?.p || 0)},${(convSynced.bun_totals?.w || 0) + (ihsanSynced.bun_totals?.w || 0)},${(convSynced.bun_totals?.l || 0) + (ihsanSynced.bun_totals?.l || 0)},${(convSynced.bun_totals?.b || 0) + (ihsanSynced.bun_totals?.b || 0)}`,
      '',
      '"2. LOOSE & PETTY CASH"',
      ...DENOMINATIONS.map((d) => {
        const p = (convSynced.pet[d.id]?.p || 0) + (ihsanSynced.pet[d.id]?.p || 0);
        const w = (convSynced.pet[d.id]?.w || 0) + (ihsanSynced.pet[d.id]?.w || 0);
        const l = (convSynced.pet[d.id]?.l || 0) + (ihsanSynced.pet[d.id]?.l || 0);
        const b = (convSynced.pet[d.id]?.b || 0) + (ihsanSynced.pet[d.id]?.b || 0);
        return `"ETB ${d.l}",${p},${w},${l},${b}`;
      }),
      `"SUBTOTAL LOOSE",${(convSynced.pet_totals?.p || 0) + (ihsanSynced.pet_totals?.p || 0)},${(convSynced.pet_totals?.w || 0) + (ihsanSynced.pet_totals?.w || 0)},${(convSynced.pet_totals?.l || 0) + (ihsanSynced.pet_totals?.l || 0)},${(convSynced.pet_totals?.b || 0) + (ihsanSynced.pet_totals?.b || 0)}`,
      '',
      `"GRAND TOTAL PHYSICAL VAULT COUNT",${prevOpeningConsolidated},${(convSynced.totals?.w || 0) + (ihsanSynced.totals?.w || 0)},${(convSynced.totals?.l || 0) + (ihsanSynced.totals?.l || 0)},${grandVaultTotalETB}`,
      '',
      '"GENERAL LEDGER (GL) RECONCILIATION"',
      `"Previous Opening Balance",${prevOpeningConsolidated}`,
      `"(+) Teller Cash Deposits (Customer In)",${tellerTotalDeposits}`,
      `"(-) Teller Cash Withdrawals (Customer Out)",${tellerTotalWithdrawals}`,
      `"(=) Net Teller Cash Flow",${netTellerCashFlow}`,
      `"(+) Additional Debit Manual Vouchers",${currentDayData.gl?.debit || 0}`,
      `"(-) Additional Credit Manual Vouchers",${currentDayData.gl?.credit || 0}`,
      `"(=) GL Expected Closing Balance",${glClosingBalance}`,
      `"Physical Vault Count (Verified)",${grandVaultTotalETB}`,
      `"Variance (Over/Short)",${glDiscrepancyVariance}`,
      `"Pending Unreturned Till Cash",${pendingTillCash}`
    ];

    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `Siinqee_Consolidated_GrandTotal_${currentDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Lock / Unlock day
  const handleLockDay = () => {
    if (currentDayData.locked) {
      if (confirm(`Unlock day ${currentDate} for supervisor corrections?`)) {
        setDb((prev) => {
          const day = deepClone(prev[currentDate]);
          day.locked = false;
          day.authorizedBy = '';
          addAuditLog('DAY_CONTROL', 'UNLOCK_DAY', 1, 0);
          return { ...prev, [currentDate]: day };
        });
      }
    } else {
      setShowAuthModal(true);
    }
  };

  const handleConfirmAuthorizeLock = () => {
    setDb((prev) => {
      const day = deepClone(prev[currentDate]);
      day.locked = true;
      day.authorizedBy = config.managerName;
      addAuditLog('DAY_CONTROL', 'LOCK_DAY', 0, 1);
      return { ...prev, [currentDate]: day };
    });
    alert(`✅ Day locked by supervisor ${config.managerName}.`);
  };

  // Backup & Restore
  const exportBackupJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify({ config, fxRates, db, auditLog }, null, 2));
    const dl = document.createElement('a');
    dl.setAttribute('href', dataStr);
    dl.setAttribute('download', `Siinqee_Cash_Position_Backup_${currentDate}.json`);
    dl.click();
  };

  const importBackupJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (confirm('Restore backup data? Existing records will be updated.')) {
          if (parsed.config) setConfig(parsed.config);
          if (parsed.fxRates) setFxRates(parsed.fxRates);
          if (parsed.db) setDb(parsed.db);
          if (parsed.auditLog) setAuditLog(parsed.auditLog);
          alert('✅ Backup restored successfully.');
        }
      } catch {
        alert('❌ Invalid JSON backup file.');
      }
    };
    reader.readAsText(file);
  };

  // Filtered tellers
  const filteredTellers = (currentDayData.tellers || []).filter((t) => {
    if (tellerTypeFilter !== 'ALL' && t.type !== tellerTypeFilter) return false;
    if (tellerVaultFilter !== 'ALL' && (t.vault || 'conv') !== tellerVaultFilter) return false;
    if (tellerSearchQuery.trim()) {
      const q = tellerSearchQuery.toLowerCase();
      if (!(`${t.id} ${t.name} ${t.notes || ''}`.toLowerCase().includes(q))) return false;
    }
    return true;
  });

  return (
    <div className="flex h-screen w-full bg-slate-100 overflow-hidden font-sans text-slate-800">
      {/* 1. ANIMATED EXECUTIVE LOGIN & LANDING PORTAL */}
      {showLanding && (
        <LoginLandingModal
          config={config}
          currentDate={currentDate}
          currentOperator={currentOperator}
          onEnter={(role, name) => {
            setCurrentOperator({ role, name });
            setShowLanding(false);
            try {
              localStorage.setItem('siinqee_active_operator', JSON.stringify({ role, name }));
            } catch {}
          }}
        />
      )}

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-40 sm:hidden transition-opacity"
        />
      )}

      {/* 2. SIDEBAR NAVIGATION (Desktop persistent, Mobile off-canvas drawer) */}
      <aside
        className={`bg-slate-950 text-slate-300 flex flex-col shrink-0 transition-all duration-300 z-50 shadow-2xl
          fixed inset-y-0 left-0 sm:static sm:z-30
          ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full sm:translate-x-0'}
          ${sidebarCollapsed ? 'sm:w-20' : 'sm:w-64'} w-72 sm:w-auto no-print`}
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-lg overflow-hidden border border-amber-500/50 bg-slate-900 shrink-0">
              <img
                src="/src/assets/images/siinqee_gold_emblem_1797709928640.jpg"
                alt="Emblem"
                className="w-full h-full object-cover"
              />
            </div>
            {(!sidebarCollapsed || mobileMenuOpen) && (
              <div className="truncate">
                <span className="font-black text-amber-400 text-sm tracking-wide block truncate">SIINQEE BANK</span>
                <span className="text-[10px] text-slate-400 font-bold block truncate">Smart Cash Position</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-1">
            {/* Desktop collapse toggle */}
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="hidden sm:block p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              title="Toggle Sidebar"
            >
              <Menu className="w-4 h-4" />
            </button>
            {/* Mobile close button */}
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="sm:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              title="Close Menu"
            >
              <X className="w-5 h-5 text-amber-400" />
            </button>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-2.5 space-y-1">
          {[
            { id: 'home', label: 'Grand Total Consolidate', icon: BarChart3 },
            { id: 'conv', label: 'Conventional Vault (CS-4)', icon: Vault },
            { id: 'ihsan', label: 'Ihsan Islamic Vault (CS-4)', icon: Moon },
            { id: 'teller', label: 'Teller & ATM Transactions', icon: Users },
            { id: 'unfit', label: 'Fit vs Unfit Currency', icon: FolderSync },
            { id: 'fx', label: 'Foreign Currency (FX)', icon: Globe2 },
            { id: 'audit', label: 'Tamper Audit Journal', icon: ShieldCheck },
            { id: 'history', label: 'Historical Archives', icon: History },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setCurrentView(item.id as any);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  isActive
                    ? 'bg-amber-500/20 text-amber-400 border-l-4 border-amber-500'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
                title={item.label}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                {(!sidebarCollapsed || mobileMenuOpen) && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer Controls */}
        <div className="p-3 border-t border-slate-800 space-y-2">
          {(!sidebarCollapsed || mobileMenuOpen) && (
            <div className="mb-2">
              <PWAInstallButton className="w-full justify-center" />
            </div>
          )}
          <button
            onClick={() => {
              setShowConfigModal(true);
              setMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white text-xs font-semibold transition cursor-pointer"
            title="Branch Profile & Logo Settings"
          >
            <Settings className="w-3.5 h-3.5 shrink-0 text-amber-500" />
            {(!sidebarCollapsed || mobileMenuOpen) && <span className="truncate">Branch Profile &amp; Logo</span>}
          </button>
          <button
            onClick={exportBackupJSON}
            className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white text-xs font-semibold transition cursor-pointer"
            title="Download JSON Backup"
          >
            <Download className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
            {(!sidebarCollapsed || mobileMenuOpen) && <span className="truncate">Backup (JSON)</span>}
          </button>
          <label className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white text-xs font-semibold transition cursor-pointer">
            <Upload className="w-3.5 h-3.5 shrink-0 text-blue-400" />
            {(!sidebarCollapsed || mobileMenuOpen) && <span className="truncate">Restore Data</span>}
            <input type="file" accept=".json" onChange={importBackupJSON} className="hidden" />
          </label>

          {(!sidebarCollapsed || mobileMenuOpen) && (
            <div className="text-[10px] text-slate-500 text-center pt-1 border-t border-slate-900">
              Enterprise Suite v8.2 PWA
            </div>
          )}
        </div>
      </aside>

      {/* 3. MAIN WORKSPACE */}
      <main className="flex-1 flex flex-col overflow-y-auto bg-slate-100 pb-16 sm:pb-0">
        {/* Global Dashboard Top Bar */}
        <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-2.5 sm:py-3 flex justify-between items-center gap-3 shrink-0 shadow-2xs no-print">
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Mobile Hamburger Menu Trigger */}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="sm:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 transition border border-slate-200 cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
              title="Open Navigation Menu"
            >
              <Menu className="w-5 h-5 text-amber-600" />
            </button>

            <div className="w-8 h-8 rounded-lg overflow-hidden border border-amber-400/50 bg-slate-900 shrink-0 hidden xs:block">
              <img
                src="/src/assets/images/siinqee_gold_emblem_1797709928640.jpg"
                alt="Logo"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-slate-900 leading-tight truncate">
                {config.branchName}
              </h2>
              <div className="text-[10px] sm:text-[11px] text-slate-500 font-medium truncate">
                Code: <strong className="text-slate-800">{config.branchCode}</strong> &bull; District: <strong className="text-slate-800">{config.district}</strong>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <OfflineIndicator />

            {/* Date Pill (Desktop) */}
            <div className="hidden md:flex items-center bg-slate-100 rounded-lg p-1 border border-slate-300">
              <input
                type="date"
                value={currentDate}
                onChange={(e) => setCurrentDate(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-800 px-2 py-0.5 focus:outline-none"
              />
              <span className="text-[11px] font-bold text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded-md ml-1">
                {gregorianToEthiopian(currentDate)}
              </span>
            </div>

            {/* Operator Duty Badge & Gateway Return Button */}
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-300/80 text-xs">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <div className="hidden lg:block text-left leading-tight">
                <span className="font-bold text-slate-900 block truncate max-w-[130px]">{currentOperator.name}</span>
                <span className="text-[10px] text-amber-800 font-semibold block truncate max-w-[130px]">{currentOperator.role.split('/')[0]}</span>
              </div>
              <button
                onClick={() => setShowLanding(true)}
                className="p-1 rounded-md hover:bg-amber-200/60 text-amber-900 transition cursor-pointer flex items-center gap-1"
                title="Switch Duty / Return to Gateway Portal"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline text-[10px] font-bold">Portal</span>
              </button>
            </div>
          </div>
        </header>

        {/* Dynamic Views Content */}
        <div className="p-4 md:p-6 flex-1 overflow-y-auto">
          {/* VIEW 1: GRAND TOTAL CONSOLIDATE (EXECUTIVE DASHBOARD) */}
          {currentView === 'home' && (
            <div className="space-y-5">
              {/* Vault Verification Sync Status Bar */}
              <div className="bg-white border-l-4 border-amber-500 rounded-xl p-3.5 shadow-xs flex flex-wrap justify-between items-center gap-3 no-print">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-xs font-black text-slate-900 uppercase">
                    Vault → Grand Total Sync:
                  </span>
                  <div className={`px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center gap-1.5 ${
                    currentDayData.vaultMeta.conv.syncedToGrand
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-amber-50 border-amber-300 text-amber-800'
                  }`}>
                    <span>Conventional:</span>
                    {currentDayData.vaultMeta.conv.syncedToGrand ? (
                      <span>✓ Verified ({currentDayData.vaultMeta.conv.verifiedAt || 'OK'})</span>
                    ) : (
                      <span className="flex items-center gap-1">
                        ⏳ Pending
                        <button
                          onClick={() => verifyAndSyncVaultToGrand('conv')}
                          className="ml-1 px-1.5 py-0.5 bg-amber-600 hover:bg-amber-700 text-white rounded text-[10px]"
                        >
                          Verify
                        </button>
                      </span>
                    )}
                  </div>

                  <div className={`px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center gap-1.5 ${
                    currentDayData.vaultMeta.ihsan.syncedToGrand
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-amber-50 border-amber-300 text-amber-800'
                  }`}>
                    <span>Ihsan Islamic:</span>
                    {currentDayData.vaultMeta.ihsan.syncedToGrand ? (
                      <span>✓ Verified ({currentDayData.vaultMeta.ihsan.verifiedAt || 'OK'})</span>
                    ) : (
                      <span className="flex items-center gap-1">
                        ⏳ Pending
                        <button
                          onClick={() => verifyAndSyncVaultToGrand('ihsan')}
                          className="ml-1 px-1.5 py-0.5 bg-amber-600 hover:bg-amber-700 text-white rounded text-[10px]"
                        >
                          Verify
                        </button>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={verifyAndSyncAllVaultsToGrand}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Verify &amp; Sync All Vaults</span>
                  </button>
                  <button
                    onClick={handleExportConsolidatedCSV}
                    className="px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-bold shadow flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Export CSV</span>
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold shadow flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Consolidated</span>
                  </button>
                </div>
              </div>

              {/* Excess Holding Warning Banner */}
              {isLimitExceeded && (
                <div className="p-3.5 bg-red-50 border border-red-300 rounded-xl flex justify-between items-center text-red-900 text-xs no-print">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                    <span>
                      ⚠️ <strong>VAULT HOLDING LIMIT EXCEEDED:</strong> Physical cash count is <strong>ETB {formatETB(grandVaultTotalETB)}</strong>, exceeding approved limit of <strong>ETB {formatETB(config.insuranceLimit)}</strong> by <strong>ETB {formatETB(excessHolding)}</strong>.
                    </span>
                  </div>
                  <button
                    onClick={() => setShowEvacuationModal(true)}
                    className="px-3 py-1.5 bg-red-700 hover:bg-red-800 text-white rounded-lg font-bold text-xs shadow shrink-0"
                  >
                    Generate Evacuation Order
                  </button>
                </div>
              )}

              {/* Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border-b-4 border-amber-500 rounded-xl p-4 shadow-xs">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                    Conventional Vault (Synced)
                  </span>
                  <div className="text-2xl font-black font-mono text-slate-900 mt-1 mb-1">
                    {formatETB(convSyncedBal)}
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {currentDayData.vaultMeta.conv.syncedToGrand ? '✓ Verified Physical Cash' : `Live: ETB ${formatETB(convLive.totals.b)}`}
                  </span>
                </div>

                <div className="bg-white border-b-4 border-emerald-600 rounded-xl p-4 shadow-xs">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                    Ihsan Islamic Vault (Synced)
                  </span>
                  <div className="text-2xl font-black font-mono text-slate-900 mt-1 mb-1">
                    {formatETB(ihsanSyncedBal)}
                  </div>
                  <span className="text-[11px] text-emerald-700 font-semibold">
                    {currentDayData.vaultMeta.ihsan.syncedToGrand ? '✓ Verified Sharia Balance' : `Live: ETB ${formatETB(ihsanLive.totals.b)}`}
                  </span>
                </div>

                <div className="bg-white border-b-4 border-blue-600 rounded-xl p-4 shadow-xs">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                    Foreign Currency (FX) Desk
                  </span>
                  <div className="text-2xl font-black font-mono text-slate-900 mt-1 mb-1">
                    {formatETB(fxTotalETB)}
                  </div>
                  <span className="text-[11px] text-blue-700 font-semibold">ETB Counter-Value</span>
                </div>

                <div className="bg-slate-950 text-white rounded-xl p-4 shadow-md flex flex-col justify-between">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                    Total Cash Position (Grand)
                  </span>
                  <div className="text-2xl font-black font-mono text-amber-400 mt-1 mb-1">
                    {formatETB(grandTotalWithFX)}
                  </div>
                  <span className="text-[11px] text-slate-400">Vaults + FX Counter-Value</span>
                </div>
              </div>

              {/* Charts Section */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 no-print">
                <div className="bg-white rounded-xl p-4 shadow-xs border border-slate-200 h-72">
                  <h4 className="text-xs font-bold text-slate-700 uppercase mb-3">Vault Composition</h4>
                  <div className="relative h-56">
                    <canvas ref={donutCanvasRef} />
                  </div>
                </div>
                <div className="lg:col-span-2 bg-white rounded-xl p-4 shadow-xs border border-slate-200 h-72">
                  <h4 className="text-xs font-bold text-slate-700 uppercase mb-3">7-Day Cash Holding Trend (ETB)</h4>
                  <div className="relative h-56">
                    <canvas ref={trendCanvasRef} />
                  </div>
                </div>
              </div>

              {/* Grand Total Consolidated CS-4 Sheet & GL Reconciliation */}
              <div className="bg-white rounded-xl p-6 md:p-8 shadow-sm border border-slate-300 max-w-5xl mx-auto printable-document" id="home-grand-sheet">
                <div className="flex flex-col sm:flex-row justify-between items-start border-b-2 border-slate-900 pb-4 mb-4 gap-4">
                  <div className="flex items-center gap-3.5">
                    {config.logoUrl ? (
                      <img src={config.logoUrl} alt="Logo" className="max-h-16 max-w-[130px] object-contain" />
                    ) : (
                      <div className="w-14 h-14 rounded-lg bg-slate-900 flex items-center justify-center text-amber-500 font-black text-2xl shadow-sm border border-amber-500/30">
                        S
                      </div>
                    )}
                    <div>
                      <h1 className="text-xl font-black text-slate-900 uppercase tracking-tight">
                        Siinqee Bank (S.C) / Baankii Siinqee
                      </h1>
                      <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider mt-0.5">
                        Consolidated Grand Total Cash Position &amp; GL Reconciliation
                      </h2>
                      <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                        Branch: <strong className="text-slate-800">{config.branchName}</strong> ({config.branchCode}) &bull; District: <strong className="text-slate-800">{config.district}</strong>
                      </div>
                    </div>
                  </div>
                  <div className="border border-slate-900 rounded p-2.5 text-right text-[11px] bg-slate-50 min-w-[220px] shadow-2xs">
                    <div className="font-mono font-bold text-slate-900 text-xs">DOC REF: SB-HQ/GL-REC-2026</div>
                    <div className="text-slate-800 font-bold mt-0.5">Date: <span className="font-mono">{currentDate}</span></div>
                    <div className="text-slate-600 font-medium">{gregorianToEthiopian(currentDate)}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      Vault Limit: <strong className="text-slate-800">ETB {formatETB(config.insuranceLimit)}</strong>
                    </div>
                  </div>
                </div>

                {/* Consolidated Denomination Table */}
                <div className="border border-slate-900 rounded overflow-x-auto text-xs mb-6 shadow-2xs">
                  <table className="w-full min-w-[540px] text-right border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-900 text-[11px]">
                        <th className="p-2 text-left border-r border-slate-400">Denom (ETB)</th>
                        <th className="p-2 border-r border-slate-400">Previous (Opening)</th>
                        <th className="p-2 border-r border-slate-400">Withdrawal (To Teller)</th>
                        <th className="p-2 border-r border-slate-400">Loading (From Teller)</th>
                        <th className="p-2">Balance (Reserve+Ret)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-300 font-mono text-[11px]">
                      <tr className="bg-slate-200 font-bold text-slate-800 text-[10px]">
                        <td colSpan={5} className="p-1.5 text-left uppercase">1. Bundle / Reserve Cash</td>
                      </tr>
                      {DENOMINATIONS.map((d) => {
                        const p = (convSynced.bun[d.id]?.p || 0) + (ihsanSynced.bun[d.id]?.p || 0);
                        const w = (convSynced.bun[d.id]?.w || 0) + (ihsanSynced.bun[d.id]?.w || 0);
                        const l = (convSynced.bun[d.id]?.l || 0) + (ihsanSynced.bun[d.id]?.l || 0);
                        const b = (convSynced.bun[d.id]?.b || 0) + (ihsanSynced.bun[d.id]?.b || 0);
                        return (
                          <tr key={`g_bun_${d.id}`}>
                            <td className="p-1.5 text-left font-sans font-bold border-r border-slate-300">ETB {d.l}</td>
                            <td className="p-1.5 border-r border-slate-300">{p ? formatETB(p) : '-'}</td>
                            <td className="p-1.5 border-r border-slate-300">{w ? formatETB(w) : '-'}</td>
                            <td className="p-1.5 border-r border-slate-300">{l ? formatETB(l) : '-'}</td>
                            <td className="p-1.5 font-bold text-slate-900">{b ? formatETB(b) : '-'}</td>
                          </tr>
                        );
                      })}
                      <tr className="bg-slate-100 font-bold border-t border-b border-slate-900">
                        <td className="p-1.5 text-left font-sans">SUBTOTAL BUNDLES</td>
                        <td className="p-1.5 border-r border-slate-300">{formatETB((convSynced.bun_totals?.p || 0) + (ihsanSynced.bun_totals?.p || 0))}</td>
                        <td className="p-1.5 border-r border-slate-300">{formatETB((convSynced.bun_totals?.w || 0) + (ihsanSynced.bun_totals?.w || 0))}</td>
                        <td className="p-1.5 border-r border-slate-300">{formatETB((convSynced.bun_totals?.l || 0) + (ihsanSynced.bun_totals?.l || 0))}</td>
                        <td className="p-1.5 font-bold text-slate-900">{formatETB((convSynced.bun_totals?.b || 0) + (ihsanSynced.bun_totals?.b || 0))}</td>
                      </tr>

                      <tr className="bg-slate-200 font-bold text-slate-800 text-[10px]">
                        <td colSpan={5} className="p-1.5 text-left uppercase">2. Loose &amp; Petty Cash</td>
                      </tr>
                      {DENOMINATIONS.map((d) => {
                        const p = (convSynced.pet[d.id]?.p || 0) + (ihsanSynced.pet[d.id]?.p || 0);
                        const w = (convSynced.pet[d.id]?.w || 0) + (ihsanSynced.pet[d.id]?.w || 0);
                        const l = (convSynced.pet[d.id]?.l || 0) + (ihsanSynced.pet[d.id]?.l || 0);
                        const b = (convSynced.pet[d.id]?.b || 0) + (ihsanSynced.pet[d.id]?.b || 0);
                        return (
                          <tr key={`g_pet_${d.id}`}>
                            <td className="p-1.5 text-left font-sans font-bold border-r border-slate-300">ETB {d.l}</td>
                            <td className="p-1.5 border-r border-slate-300">{p ? formatETB(p) : '-'}</td>
                            <td className="p-1.5 border-r border-slate-300">{w ? formatETB(w) : '-'}</td>
                            <td className="p-1.5 border-r border-slate-300">{l ? formatETB(l) : '-'}</td>
                            <td className="p-1.5 font-bold text-slate-900">{b ? formatETB(b) : '-'}</td>
                          </tr>
                        );
                      })}
                      <tr className="bg-slate-100 font-bold border-t border-b border-slate-900">
                        <td className="p-1.5 text-left font-sans">SUBTOTAL LOOSE</td>
                        <td className="p-1.5 border-r border-slate-300">{formatETB((convSynced.pet_totals?.p || 0) + (ihsanSynced.pet_totals?.p || 0))}</td>
                        <td className="p-1.5 border-r border-slate-300">{formatETB((convSynced.pet_totals?.w || 0) + (ihsanSynced.pet_totals?.w || 0))}</td>
                        <td className="p-1.5 border-r border-slate-300">{formatETB((convSynced.pet_totals?.l || 0) + (ihsanSynced.pet_totals?.l || 0))}</td>
                        <td className="p-1.5 font-bold text-slate-900">{formatETB((convSynced.pet_totals?.b || 0) + (ihsanSynced.pet_totals?.b || 0))}</td>
                      </tr>
                    </tbody>
                    <tfoot>
                      <tr className="bg-emerald-50 text-emerald-900 font-black text-sm border-t-2 border-slate-900 font-mono">
                        <td className="p-2.5 text-left font-sans">GRAND TOTAL PHYSICAL</td>
                        <td className="p-2.5 border-r border-slate-400">{formatETB(prevOpeningConsolidated)}</td>
                        <td className="p-2.5 border-r border-slate-400">{formatETB((convSynced.totals?.w || 0) + (ihsanSynced.totals?.w || 0))}</td>
                        <td className="p-2.5 border-r border-slate-400">{formatETB((convSynced.totals?.l || 0) + (ihsanSynced.totals?.l || 0))}</td>
                        <td className="p-2.5 text-emerald-800 font-black">{formatETB(grandVaultTotalETB)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* GL Reconciliation Box */}
                <div className="avoid-break grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t-2 border-slate-900 mt-6">
                  <div className="flex flex-col justify-between space-y-6 py-2">
                    <div className="space-y-1.5 border border-slate-200 rounded-lg p-3 bg-slate-50/70">
                      <h5 className="text-xs font-black uppercase text-slate-900 tracking-wider">
                        Joint Custody Certification &amp; GL Declaration
                      </h5>
                      <p className="text-[11px] text-slate-600 leading-normal">
                        We, the undersigned dual vault custodians, hereby certify that the physical cash count was conducted in presence of both parties, accurately reconciled with core banking GL balances, and certified free of unrecorded variances.
                      </p>
                    </div>

                    <div className="space-y-6 pt-2">
                      <div className="text-center">
                        <div className="border-t border-slate-900 pt-1 font-bold text-xs">{config.managerName}</div>
                        <div className="text-[10px] text-slate-500 uppercase">Branch Manager / Operations Supervisor</div>
                      </div>
                      <div className="text-center">
                        <div className="border-t border-slate-900 pt-1 font-bold text-xs">{config.scsoName || config.cashierName}</div>
                        <div className="text-[10px] text-slate-500 uppercase">SCSO-CASH / Chief Vault Custodian</div>
                      </div>
                    </div>
                  </div>

                  <div className="border-2 border-slate-900 rounded-xl p-4 bg-amber-50/30 text-xs shadow-2xs">
                    <h4 className="font-bold text-slate-900 uppercase text-center border-b border-slate-300 pb-2 mb-3">
                      General Ledger (GL) Cash Reconciliation
                    </h4>
                    <div className="space-y-2">
                      <div className="flex justify-between font-bold">
                        <span>Previous Opening Balance:</span>
                        <span className="font-mono">{formatETB(prevOpeningConsolidated)} ETB</span>
                      </div>
                      <div className="flex justify-between text-emerald-800 font-bold">
                        <span>(+) Teller Cash Deposits (Customer In):</span>
                        <span className="font-mono">+{formatETB(tellerTotalDeposits)} ETB</span>
                      </div>
                      <div className="flex justify-between text-red-800 font-bold">
                        <span>(-) Teller Cash Withdrawals (Customer Out):</span>
                        <span className="font-mono">-{formatETB(tellerTotalWithdrawals)} ETB</span>
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-500 pb-1 border-b border-slate-200">
                        <span>Net Teller Cash Flow:</span>
                        <span className="font-mono">{netTellerCashFlow >= 0 ? `+${formatETB(netTellerCashFlow)}` : formatETB(netTellerCashFlow)} ETB</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-emerald-800 font-bold">(+) Addl. Debit Manual Vouchers:</span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={currentDayData.gl?.debit || ''}
                          disabled={currentDayData.locked}
                          onChange={(e) => {
                            const val = num(e.target.value);
                            setDb((prev) => {
                              const day = deepClone(prev[currentDate]);
                              day.gl.debit = val;
                              return { ...prev, [currentDate]: day };
                            });
                          }}
                          placeholder="0.00"
                          className="w-28 px-2 py-1 text-right border border-slate-300 rounded font-mono font-bold"
                        />
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-red-800 font-bold">(-) Addl. Credit Manual Vouchers:</span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={currentDayData.gl?.credit || ''}
                          disabled={currentDayData.locked}
                          onChange={(e) => {
                            const val = num(e.target.value);
                            setDb((prev) => {
                              const day = deepClone(prev[currentDate]);
                              day.gl.credit = val;
                              return { ...prev, [currentDate]: day };
                            });
                          }}
                          placeholder="0.00"
                          className="w-28 px-2 py-1 text-right border border-slate-300 rounded font-mono font-bold"
                        />
                      </div>
                      <div className="flex justify-between font-black text-slate-900 pt-2 border-t border-slate-900">
                        <span>= GL Expected Closing Balance:</span>
                        <span className="font-mono">{formatETB(glClosingBalance)} ETB</span>
                      </div>
                      <div className="flex justify-between font-bold text-slate-800 bg-slate-100 p-1.5 rounded">
                        <span>Physical Vault Count (Verified):</span>
                        <span className="font-mono">{formatETB(grandVaultTotalETB)} ETB</span>
                      </div>
                      <div className={`flex justify-between items-center p-2 rounded border font-black ${
                        Math.abs(glDiscrepancyVariance) > 0.01
                          ? 'bg-red-100 border-red-300 text-red-900'
                          : 'bg-emerald-100 border-emerald-300 text-emerald-900'
                      }`}>
                        <span>Variance (Discrepancy):</span>
                        <span className="font-mono text-sm">
                          {glDiscrepancyVariance > 0 ? `+${formatETB(glDiscrepancyVariance)} (OVER)` : glDiscrepancyVariance < 0 ? `${formatETB(glDiscrepancyVariance)} (SHORT)` : '0.00 ✓ BALANCED'}
                        </span>
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-500 pt-1">
                        <span>Info — Pending Unreturned Till Cash:</span>
                        <span className="font-mono font-bold">{formatETB(pendingTillCash)} ETB</span>
                      </div>
                      {Math.abs(glDiscrepancyVariance) > 0.01 && (
                        <button
                          onClick={() => setShowDiscrepancyModal(true)}
                          className="w-full mt-2 py-2 bg-red-700 hover:bg-red-800 text-white rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 shadow no-print"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Generate Cash Over/Short Slip</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Printable Document Footer Notice */}
                <div className="avoid-break mt-6 pt-3 border-t border-slate-300 flex justify-between items-center text-[10px] text-slate-500 font-medium">
                  <span>FORM CS-GL-CONSOLIDATED &bull; DUAL CUSTODY VAULT CLEARING</span>
                  <span className="font-semibold text-slate-700">&copy; Ermi - All Rights Reserved</span>
                  <span>CONFIDENTIAL INTERNAL RECORD</span>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 2 & 3: FORM CS-4 VAULT RECONCILIATION SHEET (CONV OR IHSAN) */}
          {(currentView === 'conv' || currentView === 'ihsan') && (
            <div className="space-y-4">
              {/* Sticky Action Header */}
              <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md rounded-xl p-3.5 shadow-sm border-b-2 border-amber-500 flex flex-wrap justify-between items-center gap-3 no-print">
                <div className="flex items-center gap-3">
                  <span className={`px-3 py-1.5 rounded-lg text-white font-black text-xs uppercase shadow ${
                    currentView === 'conv' ? 'bg-amber-600' : 'bg-emerald-700'
                  }`}>
                    {currentView === 'conv' ? 'Conventional Vault' : 'Ihsan Islamic Vault'}
                  </span>
                  <span className="text-xs font-bold font-mono">{currentDate}</span>
                  <span className={`px-2.5 py-1 rounded text-[11px] font-bold border ${
                    currentDayData.vaultMeta[currentView].syncedToGrand
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-amber-50 border-amber-300 text-amber-800'
                  }`}>
                    {currentDayData.vaultMeta[currentView].syncedToGrand
                      ? `✓ Verified & Synced (${currentDayData.vaultMeta[currentView].verifiedAt || 'OK'})`
                      : '⏳ Pending Verification'}
                  </span>
                  {currentDayData.locked && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-700 text-white text-[10px] font-bold">
                      🔒 Dual-Locked
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => setShowBundleCalcModal(true)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold shadow flex items-center gap-1.5 cursor-pointer"
                  >
                    <Calculator className="w-3.5 h-3.5 text-amber-400" />
                    <span>Bundle Counter</span>
                  </button>
                  <button
                    onClick={() => verifyAndSyncVaultToGrand(currentView)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>✓ Verify &amp; Sync to Grand Total</span>
                  </button>
                  <button
                    onClick={() => handleExportVaultCSV(currentView as 'conv' | 'ihsan')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold shadow flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Export CSV</span>
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold shadow flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print CS-4</span>
                  </button>
                  <button
                    onClick={handleLockDay}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow flex items-center gap-1.5 cursor-pointer"
                  >
                    {currentDayData.locked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    <span>{currentDayData.locked ? 'Unlock Day' : 'Dual-Lock Day'}</span>
                  </button>
                </div>
              </div>

              {/* Printable Form CS-4 Sheet */}
              <div className="bg-white rounded-xl p-6 md:p-8 shadow-sm border border-slate-300 max-w-5xl mx-auto printable-document" id="cs4-vault-sheet">
                <div className="flex flex-col sm:flex-row justify-between items-start border-b-2 border-slate-900 pb-4 mb-4 gap-4">
                  <div className="flex items-center gap-3.5">
                    {config.logoUrl ? (
                      <img src={config.logoUrl} alt="Logo" className="max-h-16 max-w-[130px] object-contain" />
                    ) : (
                      <div className="w-14 h-14 rounded-lg bg-slate-900 flex items-center justify-center text-amber-500 font-black text-2xl shadow-sm border border-amber-500/30">
                        S
                      </div>
                    )}
                    <div>
                      <h1 className="text-xl font-black text-slate-900 uppercase tracking-tight">
                        Siinqee Bank (S.C) / Baankii Siinqee
                      </h1>
                      <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider mt-0.5">
                        Daily Vault Reconciliation Sheet (Form CS-4)
                      </h2>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                          currentView === 'conv' ? 'bg-amber-100 text-amber-800 border border-amber-300' : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        }`}>
                          {currentView === 'conv' ? 'Conventional Vault' : 'Ihsan Islamic Vault (Sharia)'}
                        </span>
                        <span className="text-[11px] text-slate-500 font-medium">
                          Branch: <strong className="text-slate-800">{config.branchName}</strong> ({config.branchCode}) &bull; District: <strong className="text-slate-800">{config.district}</strong>
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="border border-slate-900 rounded p-2.5 text-right text-[11px] bg-slate-50 min-w-[220px] shadow-2xs">
                    <div className="font-mono font-bold text-slate-900 text-xs">FORM CS-4 (REV. 2026)</div>
                    <div className="text-slate-800 font-bold mt-0.5">Date: <span className="font-mono">{currentDate}</span></div>
                    <div className="text-slate-600 font-medium">{gregorianToEthiopian(currentDate)}</div>
                    <div className="text-[10px] font-bold mt-0.5">
                      Status:{' '}
                      <span className={currentDayData.vaultMeta[currentView].syncedToGrand ? 'text-emerald-700' : 'text-amber-700'}>
                        {currentDayData.vaultMeta[currentView].syncedToGrand ? 'VERIFIED & CONSOLIDATED' : 'DRAFT / IN-VAULT'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* CS-4 Table */}
                <div className="border border-slate-900 rounded overflow-x-auto text-xs mb-6 shadow-2xs">
                  <table className="w-full min-w-[540px] text-right border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-900 text-[11px]">
                        <th className="p-2 text-left border-r border-slate-400">Denomination (ETB)</th>
                        <th className="p-2 border-r border-slate-400">Previous (Opening)</th>
                        <th className="p-2 border-r border-slate-400">Withdrawal (To Teller)</th>
                        <th className="p-2 border-r border-slate-400">Loading (From Teller)</th>
                        <th className="p-2">Balance (Reserve+Ret)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-300 font-mono text-xs">
                      <tr className="bg-slate-200 font-bold text-slate-800 text-[10px]">
                        <td colSpan={5} className="p-1.5 text-left uppercase">1. Bundle / Reserve Cash</td>
                      </tr>
                      {DENOMINATIONS.map((d) => {
                        const cell = currentDayData[currentView].bun[d.id] || { p: 0, w: 0, l: 0, b: 0 };
                        return (
                          <tr key={`bun_${d.id}`}>
                            <td className="p-1.5 text-left font-sans font-bold border-r border-slate-300">ETB {d.l}</td>
                            <td className="p-1 border-r border-slate-300">
                              <input
                                type="text"
                                disabled={currentDayData.locked}
                                value={cell.p ? cell.p : ''}
                                onChange={(e) => handleVaultCellEdit(currentView, 'bun', d.id, 'p', e.target.value)}
                                className="w-full text-right bg-transparent font-bold focus:outline-none"
                                placeholder="-"
                              />
                            </td>
                            <td className="p-1 border-r border-slate-300">
                              <input
                                type="text"
                                disabled={currentDayData.locked}
                                value={cell.w ? cell.w : ''}
                                onChange={(e) => handleVaultCellEdit(currentView, 'bun', d.id, 'w', e.target.value)}
                                className="w-full text-right bg-transparent font-bold text-red-700 focus:outline-none"
                                placeholder="-"
                              />
                            </td>
                            <td className="p-1 border-r border-slate-300">
                              <input
                                type="text"
                                disabled={currentDayData.locked}
                                value={cell.l ? cell.l : ''}
                                onChange={(e) => handleVaultCellEdit(currentView, 'bun', d.id, 'l', e.target.value)}
                                className="w-full text-right bg-transparent font-bold text-emerald-700 focus:outline-none"
                                placeholder="-"
                              />
                            </td>
                            <td className="p-1.5 font-bold text-slate-900">{cell.b ? formatETB(cell.b) : '-'}</td>
                          </tr>
                        );
                      })}
                      <tr className="bg-slate-100 font-bold border-t border-b border-slate-900">
                        <td className="p-1.5 text-left font-sans">SUBTOTAL BUNDLES</td>
                        <td className="p-1.5 border-r border-slate-300">{formatETB(currentDayData[currentView].bun_totals?.p)}</td>
                        <td className="p-1.5 border-r border-slate-300 text-red-700">{formatETB(currentDayData[currentView].bun_totals?.w)}</td>
                        <td className="p-1.5 border-r border-slate-300 text-emerald-700">{formatETB(currentDayData[currentView].bun_totals?.l)}</td>
                        <td className="p-1.5 font-bold text-slate-900">{formatETB(currentDayData[currentView].bun_totals?.b)}</td>
                      </tr>

                      <tr className="bg-slate-200 font-bold text-slate-800 text-[10px]">
                        <td colSpan={5} className="p-1.5 text-left uppercase">2. Loose &amp; Petty Cash</td>
                      </tr>
                      {DENOMINATIONS.map((d) => {
                        const cell = currentDayData[currentView].pet[d.id] || { p: 0, w: 0, l: 0, b: 0 };
                        return (
                          <tr key={`pet_${d.id}`}>
                            <td className="p-1.5 text-left font-sans font-bold border-r border-slate-300">ETB {d.l}</td>
                            <td className="p-1 border-r border-slate-300">
                              <input
                                type="text"
                                disabled={currentDayData.locked}
                                value={cell.p ? cell.p : ''}
                                onChange={(e) => handleVaultCellEdit(currentView, 'pet', d.id, 'p', e.target.value)}
                                className="w-full text-right bg-transparent font-bold focus:outline-none"
                                placeholder="-"
                              />
                            </td>
                            <td className="p-1 border-r border-slate-300">
                              <input
                                type="text"
                                disabled={currentDayData.locked}
                                value={cell.w ? cell.w : ''}
                                onChange={(e) => handleVaultCellEdit(currentView, 'pet', d.id, 'w', e.target.value)}
                                className="w-full text-right bg-transparent font-bold text-red-700 focus:outline-none"
                                placeholder="-"
                              />
                            </td>
                            <td className="p-1 border-r border-slate-300">
                              <input
                                type="text"
                                disabled={currentDayData.locked}
                                value={cell.l ? cell.l : ''}
                                onChange={(e) => handleVaultCellEdit(currentView, 'pet', d.id, 'l', e.target.value)}
                                className="w-full text-right bg-transparent font-bold text-emerald-700 focus:outline-none"
                                placeholder="-"
                              />
                            </td>
                            <td className="p-1.5 font-bold text-slate-900">{cell.b ? formatETB(cell.b) : '-'}</td>
                          </tr>
                        );
                      })}
                      <tr className="bg-slate-100 font-bold border-t border-b border-slate-900">
                        <td className="p-1.5 text-left font-sans">SUBTOTAL LOOSE</td>
                        <td className="p-1.5 border-r border-slate-300">{formatETB(currentDayData[currentView].pet_totals?.p)}</td>
                        <td className="p-1.5 border-r border-slate-300 text-red-700">{formatETB(currentDayData[currentView].pet_totals?.w)}</td>
                        <td className="p-1.5 border-r border-slate-300 text-emerald-700">{formatETB(currentDayData[currentView].pet_totals?.l)}</td>
                        <td className="p-1.5 font-bold text-slate-900">{formatETB(currentDayData[currentView].pet_totals?.b)}</td>
                      </tr>
                    </tbody>
                    <tfoot>
                      <tr className="bg-emerald-50 text-emerald-900 font-black text-sm border-t-2 border-slate-900 font-mono">
                        <td className="p-2.5 text-left font-sans">GRAND TOTAL VAULT COUNT</td>
                        <td className="p-2.5 border-r border-slate-400">{formatETB(currentDayData[currentView].totals?.p)}</td>
                        <td className="p-2.5 border-r border-slate-400 text-red-800">{formatETB(currentDayData[currentView].totals?.w)}</td>
                        <td className="p-2.5 border-r border-slate-400 text-emerald-800">{formatETB(currentDayData[currentView].totals?.l)}</td>
                        <td className="p-2.5 text-emerald-900 font-black">{formatETB(currentDayData[currentView].totals?.b)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Footer Sign-off and Digital QR */}
                <div className="avoid-break flex justify-between items-end pt-8 border-t-2 border-slate-900 mt-6 gap-4">
                  <div className="w-1/3 text-center">
                    <div className="border-t border-slate-900 pt-1 font-bold text-xs">{config.managerName}</div>
                    <div className="text-[10px] text-slate-500 uppercase">Branch Manager / Operations Supervisor</div>
                  </div>

                  <div className="text-center px-2">
                    <div ref={cs4QrRef} className="flex justify-center" />
                    <div className="text-[9px] text-slate-500 mt-1 font-mono">
                      HASH: {currentDate}-{currentView.toUpperCase()}-VAULT-OK
                    </div>
                  </div>

                  <div className="w-1/3 text-center">
                    <div className="border-t border-slate-900 pt-1 font-bold text-xs">{config.scsoName || config.cashierName}</div>
                    <div className="text-[10px] text-slate-500 uppercase">SCSO-CASH / Chief Vault Custodian</div>
                  </div>
                </div>

                {/* Printable Document Footer Notice */}
                <div className="avoid-break mt-6 pt-3 border-t border-slate-300 flex justify-between items-center text-[10px] text-slate-500 font-medium">
                  <span>FORM CS-4 VAULT RECONCILIATION &bull; DUAL KEY DIGITAL VAULT AUDIT</span>
                  <span className="font-semibold text-slate-700">&copy; Ermi - All Rights Reserved</span>
                  <span>CONFIDENTIAL INTERNAL RECORD</span>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 4: TELLER & ATM TRANSACTIONS & CLEARING */}
          {currentView === 'teller' && (
            <div className="space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-3">
                <div>
                  <h2 className="text-lg font-black text-slate-900">
                    Teller &amp; ATM Cash Transactions &amp; Denomination Clearing
                  </h2>
                  <p className="text-xs text-slate-500">
                    Capture vault advances, customer deposits &amp; withdrawals, exact return denominations, and digital handover signatures.
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => {
                      setSelectedAdvanceTellerIdx(0);
                      setShowAdvanceModal(true);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow flex items-center gap-1.5 cursor-pointer"
                    title="Open Vault-to-Teller Cash Advance Delivery Form (CS-4 Annex I)"
                  >
                    <FileText className="w-4 h-4 text-emerald-200" />
                    <span>Advance Delivery Form</span>
                  </button>
                  <button
                    onClick={() => setShowDailyReportModal(true)}
                    className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-400 text-xs font-bold shadow flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Daily Transactions Report (PDF)</span>
                  </button>
                  <button
                    onClick={handleSyncAllVerifiedTellers}
                    className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Sync All Verified to Vaults</span>
                  </button>
                  <button
                    onClick={() => {
                      setEditingTellerIdx(undefined);
                      setShowAddTellerModal(true);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black shadow flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Register Terminal</span>
                  </button>
                </div>
              </div>

              {/* KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="bg-white border-b-4 border-slate-700 rounded-xl p-3.5 shadow-xs">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Active Terminals</span>
                  <div className="text-xl font-black font-mono text-slate-900 mt-1">{currentDayData.tellers.length}</div>
                </div>
                <div className="bg-white border-b-4 border-amber-500 rounded-xl p-3.5 shadow-xs">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Advance Disbursed (Out)</span>
                  <div className="text-xl font-black font-mono text-amber-700 mt-1">{formatETB(tellerTotalAdvance)}</div>
                </div>
                <div className="bg-white border-b-4 border-emerald-500 rounded-xl p-3.5 shadow-xs">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Customer In (+)</span>
                  <div className="text-xl font-black font-mono text-emerald-700 mt-1">+{formatETB(tellerTotalDeposits)}</div>
                </div>
                <div className="bg-white border-b-4 border-red-500 rounded-xl p-3.5 shadow-xs">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Customer Out (-)</span>
                  <div className="text-xl font-black font-mono text-red-700 mt-1">-{formatETB(tellerTotalWithdrawals)}</div>
                </div>
                <div className="bg-white border-b-4 border-blue-600 rounded-xl p-3.5 shadow-xs">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Counted Return to Vault</span>
                  <div className="text-xl font-black font-mono text-blue-800 mt-1">{formatETB(tellerTotalTurnin)}</div>
                </div>
              </div>

              {/* Filter Bar */}
              <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-wrap justify-between items-center gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-slate-600 flex items-center gap-1">
                    <Filter className="w-3.5 h-3.5" /> Filter:
                  </span>
                  {(['ALL', 'TELLER', 'ATM'] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setTellerTypeFilter(mode)}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition ${
                        tellerTypeFilter === mode ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}

                  <select
                    value={tellerVaultFilter}
                    onChange={(e) => setTellerVaultFilter(e.target.value as any)}
                    className="px-2.5 py-1 border border-slate-300 rounded-md text-xs font-bold text-slate-700 bg-white"
                  >
                    <option value="ALL">All Vaults</option>
                    <option value="conv">Conventional Vault</option>
                    <option value="ihsan">Ihsan Islamic Vault</option>
                  </select>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 absolute left-2.5 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={tellerSearchQuery}
                    onChange={(e) => setTellerSearchQuery(e.target.value)}
                    placeholder="Search Terminal ID or Custodian..."
                    className="pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs w-60 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Tellers Table */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-xs">
                <table className="w-full min-w-[720px] text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-white text-[11px] font-bold">
                      <th className="p-3 border-r border-slate-800">Terminal &amp; Custodian</th>
                      <th className="p-3 border-r border-slate-800 text-right">Advance (Out)</th>
                      <th className="p-3 border-r border-slate-800 text-right text-emerald-300">Deposits (In)</th>
                      <th className="p-3 border-r border-slate-800 text-right text-red-300">Withdrawals (Out)</th>
                      <th className="p-3 border-r border-slate-800 text-right">Expected Closing</th>
                      <th className="p-3 border-r border-slate-800 text-right text-blue-300">Counted Return</th>
                      <th className="p-3 border-r border-slate-800 text-right">Till Variance</th>
                      <th className="p-3 border-r border-slate-800 text-center">Sync Status</th>
                      <th className="p-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredTellers.map((t, idx) => {
                      const adv = t.advance || 0;
                      const dep = t.deposits || 0;
                      const wdr = t.withdrawals || 0;
                      const tin = t.turnin || 0;
                      const exp = round2(adv + dep - wdr);
                      const variance = round2(tin - exp);

                      return (
                        <tr key={t.id} className="hover:bg-slate-50/80 transition">
                          <td className="p-3 border-r border-slate-200">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                t.type === 'ATM' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'
                              }`}>
                                {t.type}
                              </span>
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                t.vault === 'ihsan' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-800'
                              }`}>
                                {t.vault.toUpperCase()}
                              </span>
                              <span className="font-bold text-slate-900">{t.id}</span>
                            </div>
                            <div className="text-[11px] text-slate-600 mt-0.5 font-medium">{t.name}</div>
                            {t.notes && <div className="text-[10px] text-slate-400 italic">{t.notes}</div>}
                          </td>

                          <td className="p-3 border-r border-slate-200 text-right">
                            <input
                              type="number"
                              disabled={currentDayData.locked}
                              value={adv || ''}
                              onChange={(e) => handleUpdateTellerAmount(idx, 'advance', e.target.value)}
                              className="w-24 px-2 py-1 text-right font-mono font-bold border border-slate-300 rounded text-xs"
                              placeholder="0.00"
                            />
                          </td>

                          <td className="p-3 border-r border-slate-200 text-right">
                            <input
                              type="number"
                              disabled={currentDayData.locked}
                              value={dep || ''}
                              onChange={(e) => handleUpdateTellerAmount(idx, 'deposits', e.target.value)}
                              className="w-24 px-2 py-1 text-right font-mono font-bold text-emerald-700 border border-slate-300 rounded text-xs"
                              placeholder="0.00"
                            />
                          </td>

                          <td className="p-3 border-r border-slate-200 text-right">
                            <input
                              type="number"
                              disabled={currentDayData.locked}
                              value={wdr || ''}
                              onChange={(e) => handleUpdateTellerAmount(idx, 'withdrawals', e.target.value)}
                              className="w-24 px-2 py-1 text-right font-mono font-bold text-red-700 border border-slate-300 rounded text-xs"
                              placeholder="0.00"
                            />
                          </td>

                          <td className="p-3 border-r border-slate-200 text-right font-mono font-bold text-slate-900">
                            {formatETB(exp)}
                          </td>

                          <td className="p-3 border-r border-slate-200 text-right">
                            <input
                              type="number"
                              disabled={currentDayData.locked}
                              value={tin || ''}
                              onChange={(e) => handleUpdateTellerAmount(idx, 'turnin', e.target.value)}
                              className="w-24 px-2 py-1 text-right font-mono font-bold text-blue-800 border border-slate-300 rounded text-xs"
                              placeholder="0.00"
                            />
                          </td>

                          <td className={`p-3 border-r border-slate-200 text-right font-mono font-black ${
                            variance < -0.01 ? 'text-red-700' : variance > 0.01 ? 'text-blue-700' : 'text-emerald-700'
                          }`}>
                            {variance > 0 ? `+${formatETB(variance)}` : formatETB(variance)}
                          </td>

                          <td className="p-3 border-r border-slate-200 text-center">
                            {t.syncedToVault && !t.needsResync ? (
                              <div className="text-emerald-700 font-bold text-[10px]">
                                ✓ Synced ({t.syncedVault.toUpperCase()})
                                <div className="text-[9px] text-slate-400 font-normal">{t.syncedAt}</div>
                              </div>
                            ) : t.needsResync ? (
                              <span className="text-amber-700 font-bold text-[10px] bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                                ⚠ Modified (Re-Sync)
                              </span>
                            ) : t.verified ? (
                              <span className="text-blue-700 font-bold text-[10px]">✓ Verified</span>
                            ) : (
                              <span className="text-slate-400 text-[10px]">⏳ Pending</span>
                            )}
                          </td>

                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1.5 flex-wrap">
                              <button
                                onClick={() => {
                                  setSelectedDenomTellerIdx(idx);
                                  setShowTellerDenomModal(true);
                                }}
                                className="px-2 py-1 bg-slate-800 hover:bg-slate-900 text-white rounded text-[11px] font-bold"
                                title="Exact Denomination Breakdown"
                              >
                                🧮 Denoms
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedAdvanceTellerIdx(idx);
                                  setShowAdvanceModal(true);
                                }}
                                className="px-2 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded text-[11px] font-bold cursor-pointer"
                                title="Open Cash Advance Delivery Form (CS-4 Annex I)"
                              >
                                💵 Advance
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedHandoverTellerIdx(idx);
                                  setShowHandoverModal(true);
                                }}
                                className="px-2 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded text-[11px] font-bold"
                                title="Open Cash Handover to Vault Form with Signatures"
                              >
                                🤝 Handover
                              </button>
                              <button
                                onClick={() => handleToggleVerifyTeller(idx)}
                                className={`px-2 py-1 rounded text-[11px] font-bold ${
                                  t.verified ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                                }`}
                              >
                                {t.verified ? '✓ Verified' : 'Verify'}
                              </button>
                              <button
                                onClick={() => syncSingleTellerToVault(idx)}
                                className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-[11px] font-bold"
                              >
                                {t.syncedToVault ? '🔄 Re-Sync' : '🔄 Sync'}
                              </button>
                              {t.syncedToVault && (
                                <button
                                  onClick={() => handleUnsyncTeller(idx)}
                                  className="px-1.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-[10px] font-bold"
                                  title="Reverse Vault Sync"
                                >
                                  ↩
                                </button>
                              )}
                              <button
                                onClick={() => handleRemoveTeller(idx)}
                                className="px-1.5 py-1 text-red-600 hover:bg-red-50 rounded text-[10px] font-bold"
                                title="Remove Teller Record"
                              >
                                ✕
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VIEW 5: FIT VS UNFIT CURRENCY */}
          {currentView === 'unfit' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-lg font-black text-slate-900">
                    Fit vs. Unfit (Mutilated) Currency Inventory
                  </h2>
                  <p className="text-xs text-slate-500">
                    Compliance with National Bank of Ethiopia (NBE) Clean Money Directive.
                  </p>
                </div>
                <button
                  onClick={() => setShowUnfitScheduleModal(true)}
                  className="px-3.5 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white font-bold text-xs shadow flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>NBE Repatriation Schedule</span>
                </button>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-xs">
                <table className="w-full min-w-[680px] text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-white text-[11px]">
                      <th className="p-3">Denomination</th>
                      <th className="p-3 text-emerald-300">ATM-Fit Notes (Clean)</th>
                      <th className="p-3 text-amber-300">Counter-Fit Notes (Circulation)</th>
                      <th className="p-3 text-red-300">Mutilated / Soiled (Unfit)</th>
                      <th className="p-3 text-right">Total Holding (ETB)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {DENOMINATIONS.map((d) => {
                      const row = currentDayData.unfit?.[d.id] || { fit: 0, counter: 0, unfit: 0 };
                      const tot = (row.fit || 0) + (row.counter || 0) + (row.unfit || 0);

                      const updateUnfit = (col: 'fit' | 'counter' | 'unfit', val: string) => {
                        const parsed = num(val);
                        setDb((prev) => {
                          const day = deepClone(prev[currentDate]);
                          if (!day.unfit) day.unfit = {};
                          if (!day.unfit[d.id]) day.unfit[d.id] = { fit: 0, counter: 0, unfit: 0 };
                          day.unfit[d.id][col] = parsed;
                          return { ...prev, [currentDate]: day };
                        });
                      };

                      return (
                        <tr key={d.id}>
                          <td className="p-3 font-bold text-slate-800">ETB {d.l}</td>
                          <td className="p-2">
                            <input
                              type="number"
                              min="0"
                              value={row.fit || ''}
                              onChange={(e) => updateUnfit('fit', e.target.value)}
                              className="w-32 px-2 py-1 border border-slate-300 rounded font-mono font-bold"
                              placeholder="0"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              min="0"
                              value={row.counter || ''}
                              onChange={(e) => updateUnfit('counter', e.target.value)}
                              className="w-32 px-2 py-1 border border-slate-300 rounded font-mono font-bold"
                              placeholder="0"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              min="0"
                              value={row.unfit || ''}
                              onChange={(e) => updateUnfit('unfit', e.target.value)}
                              className="w-32 px-2 py-1 border border-red-300 text-red-700 rounded font-mono font-bold"
                              placeholder="0"
                            />
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-slate-900">{formatETB(tot)} ETB</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VIEW 6: FOREIGN CURRENCY (FX) DESK */}
          {currentView === 'fx' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-lg font-black text-slate-900">Foreign Currency (FX) Desk &amp; Valuation</h2>
                  <p className="text-xs text-slate-500">
                    Physical foreign notes revalued daily at NBE indicative buying rates.
                  </p>
                </div>
                <button
                  onClick={() => setShowFXModal(true)}
                  className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow"
                >
                  💱 Update NBE Rates
                </button>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-xs">
                <table className="w-full min-w-[680px] text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-white text-[11px]">
                      <th className="p-3">Currency Code</th>
                      <th className="p-3">Currency Name</th>
                      <th className="p-3 text-right">Physical FX Holding</th>
                      <th className="p-3 text-right">Indicative Rate (ETB)</th>
                      <th className="p-3 text-right text-blue-300">Equivalent Counter-Value (ETB)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {Object.keys(fxRates).map((code) => {
                      const cur = fxRates[code];
                      const bal = currentDayData.fx?.[code] || 0;
                      const eq = round2(bal * cur.rate);

                      const updateBal = (val: string) => {
                        const parsed = num(val);
                        setDb((prev) => {
                          const day = deepClone(prev[currentDate]);
                          if (!day.fx) day.fx = {};
                          day.fx[code] = parsed;
                          return { ...prev, [currentDate]: day };
                        });
                      };

                      return (
                        <tr key={code}>
                          <td className="p-3 font-mono font-bold text-slate-900">{code}</td>
                          <td className="p-3 text-slate-600">{cur.name}</td>
                          <td className="p-2 text-right">
                            <input
                              type="number"
                              min="0"
                              value={bal || ''}
                              onChange={(e) => updateBal(e.target.value)}
                              className="w-32 px-2 py-1 text-right border border-slate-300 rounded font-mono font-bold"
                              placeholder="0"
                            />
                          </td>
                          <td className="p-3 text-right font-mono">{formatETB(cur.rate)} ETB</td>
                          <td className="p-3 text-right font-mono font-black text-blue-700">{formatETB(eq)} ETB</td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-900 text-white font-bold font-mono">
                      <td colSpan={4} className="p-3 font-sans">TOTAL FX COUNTER-VALUE (ETB)</td>
                      <td className="p-3 text-right text-amber-400 font-black">{formatETB(fxTotalETB)} ETB</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {/* VIEW 7: TAMPER-EVIDENT ACTION AUDIT JOURNAL */}
          {currentView === 'audit' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-lg font-black text-slate-900">Tamper-Evident Action Audit Journal</h2>
                  <p className="text-xs text-slate-500">
                    Comprehensive audit log capturing every cell alteration, teller sync, denomination update, and supervisor lock.
                  </p>
                </div>
                <button
                  onClick={() => {
                    if (confirm('Clear audit trail logs?')) setAuditLog([]);
                  }}
                  className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded-lg"
                >
                  Clear Logs
                </button>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-xs">
                <table className="w-full min-w-[650px] text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-white text-[11px]">
                      <th className="p-3">Timestamp</th>
                      <th className="p-3">Operator</th>
                      <th className="p-3">Scope / Target</th>
                      <th className="p-3">Action</th>
                      <th className="p-3">Previous Value</th>
                      <th className="p-3">New Recorded Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-mono text-xs">
                    {auditLog.map((log, i) => (
                      <tr key={i} className="hover:bg-slate-50 font-sans">
                        <td className="p-3 text-slate-500">{log.timestamp}</td>
                        <td className="p-3 font-bold text-slate-800">{log.user}</td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-mono text-[10px] font-bold">
                            {log.scope}
                          </span>
                        </td>
                        <td className="p-3 font-semibold text-slate-700">{log.action}</td>
                        <td className="p-3 font-mono text-slate-500">{log.oldVal}</td>
                        <td className="p-3 font-mono font-bold text-amber-700">{log.newVal}</td>
                      </tr>
                    ))}
                    {auditLog.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-6 text-center text-slate-400">
                          No audit entries recorded yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VIEW 8: HISTORICAL ARCHIVES */}
          {currentView === 'history' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-black text-slate-900">Historical Daily Reconciliations</h2>
                <p className="text-xs text-slate-500">
                  Access archived daily cash position sheets and audit snapshots.
                </p>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-xs">
                <table className="w-full min-w-[620px] text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-white text-[11px]">
                      <th className="p-3">Date (G.C / E.C)</th>
                      <th className="p-3 text-right">Conventional (ETB)</th>
                      <th className="p-3 text-right">Ihsan Islamic (ETB)</th>
                      <th className="p-3 text-right">Grand Physical Total</th>
                      <th className="p-3 text-center">Lock Status</th>
                      <th className="p-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-mono">
                    {Object.keys(db)
                      .sort((a, b) => b.localeCompare(a))
                      .map((dStr) => {
                        const day = db[dStr];
                        const c = day?.grandSynced?.conv?.totals?.b ?? day?.conv?.totals?.b ?? 0;
                        const i = day?.grandSynced?.ihsan?.totals?.b ?? day?.ihsan?.totals?.b ?? 0;
                        const tot = round2(c + i);

                        return (
                          <tr key={dStr} className="hover:bg-slate-50">
                            <td className="p-3 font-sans font-bold text-slate-900">
                              {dStr} <span className="text-[11px] text-amber-800 font-semibold">({gregorianToEthiopian(dStr)})</span>
                            </td>
                            <td className="p-3 text-right">{formatETB(c)}</td>
                            <td className="p-3 text-right">{formatETB(i)}</td>
                            <td className="p-3 text-right font-black text-slate-900">{formatETB(tot)} ETB</td>
                            <td className="p-3 text-center font-sans">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                day.locked ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                              }`}>
                                {day.locked ? '🔒 Locked' : 'Open'}
                              </span>
                            </td>
                            <td className="p-3 text-center font-sans">
                              <button
                                onClick={() => {
                                  setCurrentDate(dStr);
                                  setCurrentView('home');
                                }}
                                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-900 text-white rounded text-[11px] font-bold"
                              >
                                Open Date
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* 4. BOTTOM PAGE FOOTER WITH MANDATORY TRADEMARK */}
        <footer className="bg-slate-950 text-slate-400 py-3 px-6 text-center text-xs border-t border-slate-800 shrink-0 no-print flex flex-col sm:flex-row justify-between items-center gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-semibold text-slate-300">Siinqee Bank (S.C) · Smart Cash Position System (Enterprise Suite v8.2)</span>
          </div>
          <div className="text-[11px] font-bold text-amber-400/90 tracking-wide">
            © Ermi - All Rights Reserved
          </div>
        </footer>

        {/* 4. MOBILE BOTTOM NAVIGATION (Thumb Zone for Phones) */}
        <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-30 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 grid grid-cols-5 h-14 items-center no-print shadow-xl">
          {[
            { id: 'home', label: 'Grand', icon: BarChart3 },
            { id: 'conv', label: 'Conv', icon: Vault },
            { id: 'ihsan', label: 'Ihsan', icon: Moon },
            { id: 'teller', label: 'Tellers', icon: Users },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setCurrentView(item.id as any);
                  setMobileMenuOpen(false);
                }}
                className={`flex flex-col items-center justify-center h-full min-h-[44px] text-[10px] font-bold transition-colors cursor-pointer ${
                  isActive ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className={`w-4 h-4 mb-0.5 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center h-full min-h-[44px] text-[10px] font-bold text-slate-400 hover:text-amber-400 cursor-pointer"
          >
            <Menu className="w-4 h-4 mb-0.5 text-slate-400" />
            <span>Menu</span>
          </button>
        </nav>
      </main>

      {/* MODALS */}
      {showConfigModal && (
        <BranchConfigModal
          config={config}
          onSave={(newCfg) => setConfig(newCfg)}
          onClose={() => setShowConfigModal(false)}
        />
      )}

      {showDailyReportModal && (
        <DailyTellerReportModal
          tellers={currentDayData.tellers}
          date={currentDate}
          config={config}
          onClose={() => setShowDailyReportModal(false)}
        />
      )}

      {showHandoverModal && currentDayData.tellers[selectedHandoverTellerIdx] && (
        <CashHandoverModal
          teller={currentDayData.tellers[selectedHandoverTellerIdx]}
          tellerIndex={selectedHandoverTellerIdx}
          date={currentDate}
          config={config}
          onUpdateSignatures={handleUpdateSignatures}
          onClose={() => setShowHandoverModal(false)}
        />
      )}

      {showAdvanceModal && currentDayData.tellers[selectedAdvanceTellerIdx] && (
        <CashAdvanceDeliveryModal
          teller={currentDayData.tellers[selectedAdvanceTellerIdx]}
          tellerIndex={selectedAdvanceTellerIdx}
          date={currentDate}
          config={config}
          onUpdateSignatures={handleUpdateAdvanceSignatures}
          onClose={() => setShowAdvanceModal(false)}
        />
      )}

      {showBundleCalcModal && (
        <BundleCalculatorModal
          currentVault={currentView === 'ihsan' ? 'ihsan' : 'conv'}
          onApply={handleApplyBundleCounter}
          onClose={() => setShowBundleCalcModal(false)}
        />
      )}

      {showTellerDenomModal && currentDayData.tellers[selectedDenomTellerIdx] && (
        <TellerDenomModal
          teller={currentDayData.tellers[selectedDenomTellerIdx]}
          tellerIndex={selectedDenomTellerIdx}
          initialTab={denomModalTab}
          onSave={handleSaveExactDenoms}
          onClose={() => setShowTellerDenomModal(false)}
        />
      )}

      {showAuthModal && (
        <SupervisorAuthModal
          managerName={config.managerName}
          expectedPin={config.managerPin}
          onAuthorize={handleConfirmAuthorizeLock}
          onClose={() => setShowAuthModal(false)}
        />
      )}

      {showAddTellerModal && (
        <AddTellerModal
          initialData={typeof editingTellerIdx === 'number' ? currentDayData.tellers[editingTellerIdx] : null}
          tellerIndex={editingTellerIdx}
          onSave={handleSaveTellerRecord}
          onClose={() => setShowAddTellerModal(false)}
        />
      )}

      {showFXModal && (
        <FXRatesModal
          rates={fxRates}
          onSave={(newRates) => setFxRates(newRates)}
          onClose={() => setShowFXModal(false)}
        />
      )}

      {showDiscrepancyModal && (
        <DiscrepancyMemoModal
          date={currentDate}
          config={config}
          prevOpening={prevOpeningConsolidated}
          tellerDeposits={tellerTotalDeposits}
          tellerWithdrawals={tellerTotalWithdrawals}
          debitVouchers={currentDayData.gl?.debit || 0}
          creditVouchers={currentDayData.gl?.credit || 0}
          glClosing={glClosingBalance}
          physCount={grandVaultTotalETB}
          variance={glDiscrepancyVariance}
          onClose={() => setShowDiscrepancyModal(false)}
        />
      )}

      {showEvacuationModal && (
        <EvacuationOrderModal
          date={currentDate}
          config={config}
          physicalCount={grandVaultTotalETB}
          excessAmount={excessHolding}
          onClose={() => setShowEvacuationModal(false)}
        />
      )}

      {showUnfitScheduleModal && (
        <UnfitScheduleModal
          date={currentDate}
          config={config}
          unfitData={currentDayData.unfit || {}}
          onClose={() => setShowUnfitScheduleModal(false)}
        />
      )}
    </div>
  );
}
