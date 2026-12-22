import React, { useState } from 'react';
import {
  BranchConfig,
  GLReconciliationData,
  GLVoucherEntry,
  TellerRecord,
  VaultData,
  VaultMeta,
} from '../types';
import { formatETB, num, round2 } from '../utils/formatters';
import {
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  FileCheck2,
  ArrowRightLeft,
  Clock,
  Info,
} from 'lucide-react';

interface GrandGLReconciliationProps {
  config: BranchConfig;
  currentDate: string;
  currentOperator: { role: string; name: string };
  locked: boolean;
  gl: GLReconciliationData;
  convSynced: VaultData;
  ihsanSynced: VaultData;
  vaultMeta: { conv: VaultMeta; ihsan: VaultMeta };
  tellers: TellerRecord[];
  onUpdateGL: (updater: (prev: GLReconciliationData) => GLReconciliationData, auditAction?: string, oldVal?: number, newVal?: number) => void;
  onOpenDiscrepancyMemo: () => void;
  onVerifyVault?: (vault: 'conv' | 'ihsan') => void;
}

export const GrandGLReconciliation: React.FC<GrandGLReconciliationProps> = ({
  config,
  currentDate,
  currentOperator,
  locked,
  gl,
  convSynced,
  ihsanSynced,
  vaultMeta,
  tellers,
  onUpdateGL,
  onOpenDiscrepancyMemo,
  onVerifyVault,
}) => {
  const vouchers = gl.vouchers || [];
  const [voucherFilter, setVoucherFilter] = useState<'ALL' | 'DEBIT' | 'CREDIT'>('ALL');
  const [newType, setNewType] = useState<'DEBIT' | 'CREDIT'>('DEBIT');
  const [newVault, setNewVault] = useState<'conv' | 'ihsan' | 'consolidated'>('conv');
  const [newRefNo, setNewRefNo] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [showLegacyInputs, setShowLegacyInputs] = useState(false);

  // Per-vault Teller totals
  const calcTellerByVault = (vaultKey: 'conv' | 'ihsan') => {
    let adv = 0;
    let dep = 0;
    let wdr = 0;
    let tin = 0;
    let pending = 0;
    tellers
      .filter((t) => (t.vault || 'conv') === vaultKey)
      .forEach((t) => {
        const a = t.advance || 0;
        const d = t.deposits || 0;
        const w = t.withdrawals || 0;
        const r = t.turnin || 0;
        const exp = round2(a + d - w);
        adv = round2(adv + a);
        dep = round2(dep + d);
        wdr = round2(wdr + w);
        tin = round2(tin + r);
        pending = round2(pending + (exp - r));
      });
    return { adv, dep, wdr, tin, net: round2(dep - wdr), pending };
  };

  const convTeller = calcTellerByVault('conv');
  const ihsanTeller = calcTellerByVault('ihsan');
  const totalDeposits = round2(convTeller.dep + ihsanTeller.dep);
  const totalWithdrawals = round2(convTeller.wdr + ihsanTeller.wdr);
  const totalNetFlow = round2(totalDeposits - totalWithdrawals);
  const totalPendingTill = round2(convTeller.pending + ihsanTeller.pending);

  // Manual Voucher sums (if vouchers exist, compute from register; else fall back to gl.debit/gl.credit)
  const hasVouchers = vouchers.length > 0;
  const voucherSum = (type: 'DEBIT' | 'CREDIT', vault?: 'conv' | 'ihsan' | 'consolidated') =>
    round2(
      vouchers
        .filter((v) => v.type === type && (!vault || v.vault === vault))
        .reduce((acc, v) => acc + (v.amount || 0), 0)
    );

  const convDebit = hasVouchers ? voucherSum('DEBIT', 'conv') : 0;
  const convCredit = hasVouchers ? voucherSum('CREDIT', 'conv') : 0;
  const ihsanDebit = hasVouchers ? voucherSum('DEBIT', 'ihsan') : 0;
  const ihsanCredit = hasVouchers ? voucherSum('CREDIT', 'ihsan') : 0;
  const sharedDebit = hasVouchers ? voucherSum('DEBIT', 'consolidated') : gl.debit || 0;
  const sharedCredit = hasVouchers ? voucherSum('CREDIT', 'consolidated') : gl.credit || 0;

  const totalDebit = hasVouchers ? voucherSum('DEBIT') : gl.debit || 0;
  const totalCredit = hasVouchers ? voucherSum('CREDIT') : gl.credit || 0;

  // Vault Opening & Physical Synced Balances
  const convOpening = round2(convSynced.totals?.p || 0);
  const ihsanOpening = round2(ihsanSynced.totals?.p || 0);
  const totalOpening = round2(convOpening + ihsanOpening);

  const convPhysical = round2(convSynced.totals?.b || 0);
  const ihsanPhysical = round2(ihsanSynced.totals?.b || 0);
  const totalPhysical = round2(convPhysical + ihsanPhysical);

  // GL Expected Closing Balances
  const convExpectedGL = round2(convOpening + convTeller.dep - convTeller.wdr + convDebit - convCredit);
  const ihsanExpectedGL = round2(ihsanOpening + ihsanTeller.dep - ihsanTeller.wdr + ihsanDebit - ihsanCredit);
  const totalExpectedGL = round2(
    totalOpening + totalDeposits - totalWithdrawals + totalDebit - totalCredit
  );

  // Variances (Physical - GL Expected)
  const convVariance = round2(convPhysical - convExpectedGL);
  const ihsanVariance = round2(ihsanPhysical - ihsanExpectedGL);
  const totalVariance = round2(totalPhysical - totalExpectedGL);

  // Optional 3-way cross-check against Core Banking System GL Statement
  const hasCoreStatement =
    gl.coreBankingGLBalance !== undefined && gl.coreBankingGLBalance !== null;
  const coreStatementVal = hasCoreStatement ? Number(gl.coreBankingGLBalance) : 0;
  const coreVsExpectedDiff = hasCoreStatement ? round2(totalExpectedGL - coreStatementVal) : 0;
  const coreVsPhysicalDiff = hasCoreStatement ? round2(totalPhysical - coreStatementVal) : 0;

  // Pending till cash bridge check
  const reconciledWithPendingTill =
    Math.abs(totalVariance) > 0.01 &&
    Math.abs(totalPendingTill) > 0.01 &&
    Math.abs(round2(totalPhysical + totalPendingTill - totalExpectedGL)) <= 0.01;

  const bothVaultsSynced = vaultMeta.conv.syncedToGrand && vaultMeta.ihsan.syncedToGrand;
  const isBalanced = Math.abs(totalVariance) <= 0.01;
  const isCoreBalanced = !hasCoreStatement || Math.abs(coreVsPhysicalDiff) <= 0.01;

  const filteredVouchers = vouchers.filter((v) =>
    voucherFilter === 'ALL' ? true : v.type === voucherFilter
  );

  const handleAddVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    if (locked) return;
    const amt = round2(num(newAmount));
    if (!newDesc.trim()) {
      setFormError('Enter a short voucher description.');
      return;
    }
    if (amt <= 0) {
      setFormError('Enter an amount greater than 0.00 ETB.');
      return;
    }
    setFormError(null);

    const nextSeq = String(vouchers.length + 1).padStart(3, '0');
    const refNo = newRefNo.trim() || `${newType === 'DEBIT' ? 'DRV' : 'CRV'}-${nextSeq}`;
    const entry: GLVoucherEntry = {
      id: `vch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      refNo,
      type: newType,
      vault: newVault,
      description: newDesc.trim(),
      amount: amt,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdBy: currentOperator.name,
    };

    const nextVouchers = [...vouchers, entry];
    const nextDebit = round2(
      nextVouchers.filter((v) => v.type === 'DEBIT').reduce((s, v) => s + v.amount, 0)
    );
    const nextCredit = round2(
      nextVouchers.filter((v) => v.type === 'CREDIT').reduce((s, v) => s + v.amount, 0)
    );

    onUpdateGL(
      (prev) => ({
        ...prev,
        vouchers: nextVouchers,
        debit: nextDebit,
        credit: nextCredit,
        status: 'PENDING',
      }),
      `ADD_GL_${newType}_VOUCHER`,
      newType === 'DEBIT' ? gl.debit || 0 : gl.credit || 0,
      newType === 'DEBIT' ? nextDebit : nextCredit
    );

    setNewRefNo('');
    setNewDesc('');
    setNewAmount('');
  };

  const handleDeleteVoucher = (id: string) => {
    if (locked) return;
    const target = vouchers.find((v) => v.id === id);
    const nextVouchers = vouchers.filter((v) => v.id !== id);
    const nextDebit = round2(
      nextVouchers.filter((v) => v.type === 'DEBIT').reduce((s, v) => s + v.amount, 0)
    );
    const nextCredit = round2(
      nextVouchers.filter((v) => v.type === 'CREDIT').reduce((s, v) => s + v.amount, 0)
    );

    onUpdateGL(
      (prev) => ({
        ...prev,
        vouchers: nextVouchers,
        debit: nextDebit,
        credit: nextCredit,
        status: 'PENDING',
      }),
      'REMOVE_GL_VOUCHER',
      target?.amount || 0,
      0
    );
  };

  const handleMarkReconciled = () => {
    if (locked) return;
    const stamp = new Date().toLocaleString([], {
      hour: '2-digit',
      minute: '2-digit',
      month: 'short',
      day: 'numeric',
    });
    const nextStatus = isBalanced && isCoreBalanced ? 'BALANCED' : 'INVESTIGATING';
    onUpdateGL(
      (prev) => ({
        ...prev,
        status: nextStatus,
        reconciledAt: stamp,
        reconciledBy: currentOperator.name,
      }),
      'GL_MARK_RECONCILED',
      0,
      totalExpectedGL
    );
  };

  const handleApproveGL = () => {
    if (locked) return;
    const stamp = new Date().toLocaleString([], {
      hour: '2-digit',
      minute: '2-digit',
      month: 'short',
      day: 'numeric',
    });
    onUpdateGL(
      (prev) => ({
        ...prev,
        status: 'APPROVED',
        managerApprovedAt: stamp,
        managerApprovedBy: currentOperator.name,
      }),
      'GL_MANAGER_APPROVED',
      0,
      totalPhysical
    );
  };

  const formatSigned = (val: number) => {
    if (val > 0.005) return `+${formatETB(val)}`;
    if (val < -0.005) return formatETB(val);
    return '0.00';
  };

  const statusLabel = (() => {
    if (gl.status === 'APPROVED') return { text: 'Manager Approved', cls: 'text-emerald-800 bg-emerald-50 border-emerald-300' };
    if (gl.status === 'BALANCED' && isBalanced) return { text: 'Reconciled · Balanced', cls: 'text-emerald-800 bg-emerald-50 border-emerald-300' };
    if (gl.status === 'INVESTIGATING' || !isBalanced) return { text: isBalanced ? 'Under Review' : 'Variance Detected', cls: isBalanced ? 'text-amber-800 bg-amber-50 border-amber-300' : 'text-red-800 bg-red-50 border-red-300' };
    return { text: isBalanced ? 'Balanced · Ready to Sign' : 'Pending Reconciliation', cls: isBalanced ? 'text-blue-800 bg-blue-50 border-blue-300' : 'text-amber-800 bg-amber-50 border-amber-300' };
  })();

  const isManagerRole =
    currentOperator.role.toLowerCase().includes('manager') ||
    currentOperator.role.toLowerCase().includes('supervisor');

  return (
    <div className="pt-6 border-t-2 border-slate-900 mt-6 space-y-6 avoid-break">
      {/* Section Heading & 3-Step Readiness Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-black text-slate-900 uppercase tracking-wide flex items-center gap-2">
            <ArrowRightLeft className="w-4 h-4 text-slate-700 no-print" />
            <span>Grand General Ledger (GL) Cash Reconciliation</span>
          </h4>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Vault-by-vault and consolidated proof against Core Banking GL balance · {currentDate}
          </p>
        </div>

        <div className={`px-3 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-auto ${statusLabel.cls}`}>
          {isBalanced ? (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{statusLabel.text}</span>
        </div>
      </div>

      {/* 3-Pillar Reconciliation Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="border border-slate-300 rounded-lg p-3 bg-slate-50/70">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-500">1. Vault Sync Status</span>
            <span className={`text-[11px] font-bold ${bothVaultsSynced ? 'text-emerald-700' : 'text-amber-700'}`}>
              {bothVaultsSynced ? '2/2 Synced' : `${(vaultMeta.conv.syncedToGrand ? 1 : 0) + (vaultMeta.ihsan.syncedToGrand ? 1 : 0)}/2 Synced`}
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-700">
            <span>Conv: {vaultMeta.conv.syncedToGrand ? 'Verified' : 'Pending'}</span>
            {!vaultMeta.conv.syncedToGrand && onVerifyVault && !locked && (
              <button
                type="button"
                onClick={() => onVerifyVault('conv')}
                className="text-amber-700 hover:text-amber-900 font-bold underline cursor-pointer no-print"
              >
                Sync Now
              </button>
            )}
            <span>Ihsan: {vaultMeta.ihsan.syncedToGrand ? 'Verified' : 'Pending'}</span>
            {!vaultMeta.ihsan.syncedToGrand && onVerifyVault && !locked && (
              <button
                type="button"
                onClick={() => onVerifyVault('ihsan')}
                className="text-emerald-700 hover:text-emerald-900 font-bold underline cursor-pointer no-print"
              >
                Sync Now
              </button>
            )}
          </div>
        </div>

        <div className="border border-slate-300 rounded-lg p-3 bg-slate-50/70">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-500">2. Physical vs GL Expected</span>
            <span className={`text-[11px] font-bold font-mono tabular-nums ${isBalanced ? 'text-emerald-700' : 'text-red-700'}`}>
              {isBalanced ? '0.00 Balanced' : `${formatSigned(totalVariance)} ${totalVariance > 0 ? 'Over' : 'Short'}`}
            </span>
          </div>
          <div className="mt-1.5 text-[11px] text-slate-600 font-mono tabular-nums flex justify-between">
            <span>Phys: {formatETB(totalPhysical)}</span>
            <span>GL: {formatETB(totalExpectedGL)}</span>
          </div>
        </div>

        <div className="border border-slate-300 rounded-lg p-3 bg-slate-50/70">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-500">3. Pending Till Cash</span>
            <span className={`text-[11px] font-bold font-mono tabular-nums ${Math.abs(totalPendingTill) > 0.01 ? 'text-amber-700' : 'text-slate-600'}`}>
              {formatETB(totalPendingTill)} ETB
            </span>
          </div>
          <div className="mt-1.5 text-[11px] text-slate-600 truncate">
            {reconciledWithPendingTill
              ? 'Explains exact variance!'
              : Math.abs(totalPendingTill) > 0.01
                ? 'Unreturned advance in teller tills'
                : 'All teller tills returned'}
          </div>
        </div>
      </div>

      {/* Pending Till Cash Bridge Callout */}
      {reconciledWithPendingTill && (
        <div className="p-3 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs flex items-start gap-2.5">
          <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <strong>Pending Till Bridge Match:</strong> The vault variance of{' '}
            <span className="font-mono font-bold tabular-nums">{formatSigned(totalVariance)} ETB</span>{' '}
            equals the unreturned cash held in teller tills (
            <span className="font-mono font-bold tabular-nums">{formatETB(totalPendingTill)} ETB</span>).
            Physical Vault ({formatETB(totalPhysical)}) + Pending Till ({formatETB(totalPendingTill)}) ={' '}
            <strong className="font-mono tabular-nums">{formatETB(round2(totalPhysical + totalPendingTill))} ETB</strong>,
            matching the Expected GL Balance.
          </div>
        </div>
      )}

      {/* Multi-Vault GL Reconciliation Matrix */}
      <div className="border border-slate-900 rounded-lg overflow-x-auto text-xs">
        <table className="w-full min-w-[680px] border-collapse">
          <thead>
            <tr className="bg-slate-900 text-white text-[11px]">
              <th className="p-2.5 text-left border-r border-slate-700 font-semibold">Reconciliation Line Item</th>
              <th className="p-2.5 text-right border-r border-slate-700 font-semibold text-amber-300">
                Conventional Vault
              </th>
              <th className="p-2.5 text-right border-r border-slate-700 font-semibold text-emerald-300">
                Ihsan Islamic Vault
              </th>
              <th className="p-2.5 text-right font-bold text-white bg-slate-800">
                Consolidated Grand GL
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-300 font-mono tabular-nums text-[11px]">
            {/* GL Account Code Row */}
            <tr className="bg-slate-50 font-sans">
              <td className="p-2 font-semibold text-slate-700 border-r border-slate-300">
                Core Banking GL Account Code
              </td>
              <td className="p-1.5 text-right border-r border-slate-300">
                <input
                  type="text"
                  value={gl.convGLAccountCode ?? '1011001'}
                  disabled={locked}
                  onChange={(e) =>
                    onUpdateGL((prev) => ({ ...prev, convGLAccountCode: e.target.value }))
                  }
                  placeholder="1011001"
                  className="w-28 px-2 py-1 text-right font-mono text-[11px] font-semibold border border-slate-300 rounded bg-white text-slate-800 disabled:bg-transparent disabled:border-transparent"
                />
              </td>
              <td className="p-1.5 text-right border-r border-slate-300">
                <input
                  type="text"
                  value={gl.ihsanGLAccountCode ?? '1012001'}
                  disabled={locked}
                  onChange={(e) =>
                    onUpdateGL((prev) => ({ ...prev, ihsanGLAccountCode: e.target.value }))
                  }
                  placeholder="1012001"
                  className="w-28 px-2 py-1 text-right font-mono text-[11px] font-semibold border border-slate-300 rounded bg-white text-slate-800 disabled:bg-transparent disabled:border-transparent"
                />
              </td>
              <td className="p-2 text-right font-mono text-[11px] text-slate-500 bg-slate-100/70">
                Combined Cash GL
              </td>
            </tr>

            <tr>
              <td className="p-2 font-sans font-semibold text-slate-900 border-r border-slate-300">
                Opening Vault Balance (Previous)
              </td>
              <td className="p-2 text-right border-r border-slate-300">{formatETB(convOpening)}</td>
              <td className="p-2 text-right border-r border-slate-300">{formatETB(ihsanOpening)}</td>
              <td className="p-2 text-right font-bold text-slate-900 bg-slate-50">{formatETB(totalOpening)}</td>
            </tr>

            <tr className="bg-emerald-50/35">
              <td className="p-2 font-sans font-semibold text-emerald-900 border-r border-slate-300">
                (+) Teller Cash Deposits (Customer In)
              </td>
              <td className="p-2 text-right text-emerald-800 border-r border-slate-300">+{formatETB(convTeller.dep)}</td>
              <td className="p-2 text-right text-emerald-800 border-r border-slate-300">+{formatETB(ihsanTeller.dep)}</td>
              <td className="p-2 text-right font-bold text-emerald-900 bg-emerald-50/60">+{formatETB(totalDeposits)}</td>
            </tr>

            <tr className="bg-red-50/35">
              <td className="p-2 font-sans font-semibold text-red-900 border-r border-slate-300">
                (-) Teller Cash Withdrawals (Customer Out)
              </td>
              <td className="p-2 text-right text-red-800 border-r border-slate-300">-{formatETB(convTeller.wdr)}</td>
              <td className="p-2 text-right text-red-800 border-r border-slate-300">-{formatETB(ihsanTeller.wdr)}</td>
              <td className="p-2 text-right font-bold text-red-900 bg-red-50/60">-{formatETB(totalWithdrawals)}</td>
            </tr>

            <tr className="bg-slate-50/60">
              <td className="p-1.5 font-sans text-slate-500 border-r border-slate-300 pl-4">
                Net Teller Cash Flow
              </td>
              <td className="p-1.5 text-right text-slate-600 border-r border-slate-300">{formatSigned(convTeller.net)}</td>
              <td className="p-1.5 text-right text-slate-600 border-r border-slate-300">{formatSigned(ihsanTeller.net)}</td>
              <td className="p-1.5 text-right font-semibold text-slate-700 bg-slate-100/60">{formatSigned(totalNetFlow)}</td>
            </tr>

            <tr>
              <td className="p-2 font-sans font-semibold text-emerald-900 border-r border-slate-300">
                (+) Manual Debit Vouchers
                {sharedDebit > 0 && hasVouchers && (
                  <span className="ml-1.5 text-[10px] font-normal text-slate-500">
                    (incl. +{formatETB(sharedDebit)} shared)
                  </span>
                )}
              </td>
              <td className="p-2 text-right text-emerald-800 border-r border-slate-300">
                {convDebit > 0 ? `+${formatETB(convDebit)}` : '0.00'}
              </td>
              <td className="p-2 text-right text-emerald-800 border-r border-slate-300">
                {ihsanDebit > 0 ? `+${formatETB(ihsanDebit)}` : '0.00'}
              </td>
              <td className="p-2 text-right font-bold text-emerald-900 bg-slate-50">
                +{formatETB(totalDebit)}
              </td>
            </tr>

            <tr>
              <td className="p-2 font-sans font-semibold text-red-900 border-r border-slate-300">
                (-) Manual Credit Vouchers
                {sharedCredit > 0 && hasVouchers && (
                  <span className="ml-1.5 text-[10px] font-normal text-slate-500">
                    (incl. -{formatETB(sharedCredit)} shared)
                  </span>
                )}
              </td>
              <td className="p-2 text-right text-red-800 border-r border-slate-300">
                {convCredit > 0 ? `-${formatETB(convCredit)}` : '0.00'}
              </td>
              <td className="p-2 text-right text-red-800 border-r border-slate-300">
                {ihsanCredit > 0 ? `-${formatETB(ihsanCredit)}` : '0.00'}
              </td>
              <td className="p-2 text-right font-bold text-red-900 bg-slate-50">
                -{formatETB(totalCredit)}
              </td>
            </tr>

            <tr className="bg-slate-100 border-t-2 border-slate-900 font-bold">
              <td className="p-2.5 font-sans text-slate-950 border-r border-slate-400">
                = Expected GL Closing Balance
              </td>
              <td className="p-2.5 text-right text-slate-900 border-r border-slate-400">{formatETB(convExpectedGL)}</td>
              <td className="p-2.5 text-right text-slate-900 border-r border-slate-400">{formatETB(ihsanExpectedGL)}</td>
              <td className="p-2.5 text-right text-slate-950 text-xs font-black bg-slate-200/80">{formatETB(totalExpectedGL)}</td>
            </tr>

            <tr className="bg-blue-50/40 font-bold">
              <td className="p-2.5 font-sans text-slate-900 border-r border-slate-400">
                Physical Vault Count (Synced)
              </td>
              <td className="p-2.5 text-right text-blue-900 border-r border-slate-400">{formatETB(convPhysical)}</td>
              <td className="p-2.5 text-right text-blue-900 border-r border-slate-400">{formatETB(ihsanPhysical)}</td>
              <td className="p-2.5 text-right text-blue-950 text-xs font-black bg-blue-50">{formatETB(totalPhysical)}</td>
            </tr>

            <tr className="font-black border-t border-slate-900">
              <td className="p-2.5 font-sans text-slate-950 uppercase text-[11px] border-r border-slate-400">
                Variance (Physical − Expected GL)
              </td>
              <td className={`p-2.5 text-right border-r border-slate-400 ${Math.abs(convVariance) > 0.01 ? (convVariance < 0 ? 'text-red-700 bg-red-50' : 'text-blue-700 bg-blue-50') : 'text-emerald-700 bg-emerald-50/60'}`}>
                {Math.abs(convVariance) <= 0.01 ? '0.00 OK' : `${formatSigned(convVariance)} ${convVariance > 0 ? 'OVER' : 'SHORT'}`}
              </td>
              <td className={`p-2.5 text-right border-r border-slate-400 ${Math.abs(ihsanVariance) > 0.01 ? (ihsanVariance < 0 ? 'text-red-700 bg-red-50' : 'text-blue-700 bg-blue-50') : 'text-emerald-700 bg-emerald-50/60'}`}>
                {Math.abs(ihsanVariance) <= 0.01 ? '0.00 OK' : `${formatSigned(ihsanVariance)} ${ihsanVariance > 0 ? 'OVER' : 'SHORT'}`}
              </td>
              <td className={`p-2.5 text-right text-xs ${Math.abs(totalVariance) > 0.01 ? (totalVariance < 0 ? 'text-red-900 bg-red-100' : 'text-blue-900 bg-blue-100') : 'text-emerald-900 bg-emerald-100'}`}>
                {Math.abs(totalVariance) <= 0.01
                  ? '0.00 BALANCED'
                  : `${formatSigned(totalVariance)} ${totalVariance > 0 ? 'OVER' : 'SHORT'}`}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* 3-Way Core Banking GL Statement Cross-Check */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 border border-slate-300 rounded-lg p-4 bg-white space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
            <div>
              <h5 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                Manual GL Voucher Register
              </h5>
              <p className="text-[11px] text-slate-500">
                Itemize CIT shipments, manual adjustments, and debit/credit slips.
              </p>
            </div>
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg text-[11px] no-print">
              {(['ALL', 'DEBIT', 'CREDIT'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setVoucherFilter(tab)}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    voucherFilter === tab
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab === 'ALL' ? `All (${vouchers.length})` : tab === 'DEBIT' ? 'Debit (+)' : 'Credit (-)'}
                </button>
              ))}
            </div>
          </div>

          {/* Add Voucher Form */}
          {!locked && (
            <form onSubmit={handleAddVoucher} className="grid grid-cols-1 sm:grid-cols-12 gap-2 no-print">
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as 'DEBIT' | 'CREDIT')}
                aria-label="Voucher Type"
                className="sm:col-span-2 px-2 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white text-slate-800"
              >
                <option value="DEBIT">Debit (+)</option>
                <option value="CREDIT">Credit (-)</option>
              </select>
              <select
                value={newVault}
                onChange={(e) => setNewVault(e.target.value as 'conv' | 'ihsan' | 'consolidated')}
                aria-label="Target Vault"
                className="sm:col-span-2 px-2 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white text-slate-800"
              >
                <option value="conv">Conv</option>
                <option value="ihsan">Ihsan</option>
                <option value="consolidated">Shared</option>
              </select>
              <input
                type="text"
                value={newRefNo}
                onChange={(e) => setNewRefNo(e.target.value)}
                placeholder="Ref #"
                className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono bg-white"
              />
              <input
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Description (e.g., CIT shipment in)"
                className="sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              />
              <input
                type="number"
                step="0.01"
                min="0"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                placeholder="Amount"
                className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono text-right bg-white"
              />
              <button
                type="submit"
                className="sm:col-span-1 px-2 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center cursor-pointer"
                title="Add Manual GL Voucher"
              >
                <Plus className="w-4 h-4" />
              </button>
              {formError && (
                <div className="sm:col-span-12 text-[11px] font-semibold text-red-700">{formError}</div>
              )}
            </form>
          )}

          {/* Voucher List Table */}
          {filteredVouchers.length > 0 ? (
            <div className="border border-slate-200 rounded-lg overflow-x-auto">
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <th className="p-2 text-left font-semibold">Ref</th>
                    <th className="p-2 text-left font-semibold">Vault</th>
                    <th className="p-2 text-left font-semibold">Description</th>
                    <th className="p-2 text-right font-semibold">Amount (ETB)</th>
                    {!locked && <th className="p-2 text-center w-8 no-print" />}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredVouchers.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50/70">
                      <td className="p-2 font-mono font-semibold text-slate-800 whitespace-nowrap">{v.refNo}</td>
                      <td className="p-2 text-slate-600 capitalize whitespace-nowrap">
                        {v.vault === 'conv' ? 'Conv' : v.vault === 'ihsan' ? 'Ihsan' : 'Shared'}
                      </td>
                      <td className="p-2 text-slate-800">
                        {v.description}
                        <span className="text-[10px] text-slate-400 ml-1.5 no-print">· {v.createdAt}</span>
                      </td>
                      <td className={`p-2 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                        v.type === 'DEBIT' ? 'text-emerald-700' : 'text-red-700'
                      }`}>
                        {v.type === 'DEBIT' ? '+' : '-'}{formatETB(v.amount)}
                      </td>
                      {!locked && (
                        <td className="p-2 text-center no-print">
                          <button
                            type="button"
                            onClick={() => handleDeleteVoucher(v.id)}
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer rounded"
                            title="Delete voucher"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-4 px-3 bg-slate-50/70 rounded-lg border border-dashed border-slate-300 text-[11px] text-slate-500">
              No itemized vouchers recorded yet. Use the form above to log manual debit/credit adjustments.
              {!locked && (
                <div className="mt-2 no-print">
                  <button
                    type="button"
                    onClick={() => setShowLegacyInputs((s) => !s)}
                    className="text-slate-700 underline underline-offset-2 font-semibold cursor-pointer"
                  >
                    {showLegacyInputs ? 'Hide quick lump-sum totals' : 'Or enter quick lump-sum Debit/Credit totals'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Optional Quick Lump-Sum Totals (when no itemized vouchers exist) */}
          {!hasVouchers && (showLegacyInputs || (gl.debit || 0) > 0 || (gl.credit || 0) > 0) && (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <label className="block text-[11px]">
                <span className="font-semibold text-emerald-800 block mb-1">Lump-sum Debit (+)</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={gl.debit || ''}
                  disabled={locked}
                  onChange={(e) => {
                    const val = num(e.target.value);
                    onUpdateGL((prev) => ({ ...prev, debit: val }));
                  }}
                  placeholder="0.00"
                  className="w-full px-2.5 py-1.5 text-right border border-slate-300 rounded-lg font-mono font-bold tabular-nums"
                />
              </label>
              <label className="block text-[11px]">
                <span className="font-semibold text-red-800 block mb-1">Lump-sum Credit (-)</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={gl.credit || ''}
                  disabled={locked}
                  onChange={(e) => {
                    const val = num(e.target.value);
                    onUpdateGL((prev) => ({ ...prev, credit: val }));
                  }}
                  placeholder="0.00"
                  className="w-full px-2.5 py-1.5 text-right border border-slate-300 rounded-lg font-mono font-bold tabular-nums"
                />
              </label>
            </div>
          )}
        </div>

        {/* Core Banking GL Statement Cross-Check + Notes */}
        <div className="lg:col-span-5 border border-slate-300 rounded-lg p-4 bg-slate-50/70 space-y-3 text-xs">
          <div className="border-b border-slate-200 pb-2">
            <h5 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Core Banking Statement Check
            </h5>
            <p className="text-[11px] text-slate-500">
              Compare against your Core Banking end-of-day GL balance.
            </p>
          </div>

          <label className="block">
            <span className="text-[11px] font-semibold text-slate-700 block mb-1">
              Core Banking GL Statement Balance (ETB)
            </span>
            <input
              type="number"
              step="0.01"
              value={hasCoreStatement ? gl.coreBankingGLBalance ?? '' : ''}
              disabled={locked}
              onChange={(e) => {
                const raw = e.target.value;
                onUpdateGL((prev) => ({
                  ...prev,
                  coreBankingGLBalance: raw === '' ? null : num(raw),
                }));
              }}
              placeholder="Enter GL printout balance..."
              className="w-full px-3 py-2 text-right border border-slate-300 rounded-lg font-mono tabular-nums font-bold text-slate-900 bg-white disabled:bg-transparent"
            />
          </label>

          {hasCoreStatement && (
            <div className="space-y-1.5 text-[11px] font-mono tabular-nums pt-1">
              <div className="flex justify-between items-center py-1 border-b border-slate-200">
                <span className="font-sans text-slate-600">Statement vs Expected GL:</span>
                <span className={Math.abs(coreVsExpectedDiff) <= 0.01 ? 'text-emerald-700 font-bold' : 'text-red-700 font-bold'}>
                  {Math.abs(coreVsExpectedDiff) <= 0.01 ? '0.00 Match' : `${formatSigned(coreVsExpectedDiff)} Diff`}
                </span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="font-sans text-slate-600">Statement vs Physical Count:</span>
                <span className={Math.abs(coreVsPhysicalDiff) <= 0.01 ? 'text-emerald-700 font-bold' : 'text-red-700 font-bold'}>
                  {Math.abs(coreVsPhysicalDiff) <= 0.01 ? '0.00 Match' : `${formatSigned(coreVsPhysicalDiff)} Diff`}
                </span>
              </div>
            </div>
          )}

          {/* Reconciliation Notes */}
          <label className="block pt-1">
            <span className="text-[11px] font-semibold text-slate-700 block mb-1">
              Reconciliation Notes / Variance Explanation
            </span>
            <textarea
              rows={2}
              value={gl.notes || ''}
              disabled={locked}
              onChange={(e) => onUpdateGL((prev) => ({ ...prev, notes: e.target.value }))}
              placeholder="Record voucher references, pending CIT confirmations, or variance findings..."
              className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-[11px] bg-white text-slate-800 resize-none disabled:bg-transparent"
            />
          </label>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2 pt-1 no-print">
            {!locked && (
              <>
                <button
                  type="button"
                  onClick={handleMarkReconciled}
                  className="flex-1 min-w-[140px] py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  <span>Mark Reconciled</span>
                </button>
                <button
                  type="button"
                  onClick={handleApproveGL}
                  disabled={!isManagerRole && gl.status === 'APPROVED'}
                  className="flex-1 min-w-[140px] py-2 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{gl.status === 'APPROVED' ? 'Approved' : 'Approve GL'}</span>
                </button>
              </>
            )}
            {(Math.abs(totalVariance) > 0.01 || (hasCoreStatement && Math.abs(coreVsPhysicalDiff) > 0.01)) && (
              <button
                type="button"
                onClick={onOpenDiscrepancyMemo}
                className="w-full py-2 px-3 rounded-lg bg-red-700 hover:bg-red-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Generate Cash Over/Short Slip</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Dual Custody Certification & Digital Sign-Off Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-300">
        <div className="space-y-3">
          <div className="text-[11px] text-slate-600 leading-relaxed border border-slate-200 rounded-lg p-3 bg-slate-50/70">
            <strong className="text-slate-900 block mb-0.5">Joint Custody GL Certification</strong>
            We certify that physical cash in both Conventional and Ihsan vaults was counted jointly,
            reconciled against teller transactions and itemized manual vouchers, and verified with
            core banking GL records.
          </div>
          {(gl.reconciledAt || gl.managerApprovedAt) && (
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-600">
              {gl.reconciledAt && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-500" />
                  Reconciled by <strong>{gl.reconciledBy}</strong> ({gl.reconciledAt})
                </span>
              )}
              {gl.managerApprovedAt && (
                <span className="inline-flex items-center gap-1 text-emerald-800">
                  <CheckCircle2 className="w-3 h-3" />
                  Approved by <strong>{gl.managerApprovedBy}</strong> ({gl.managerApprovedAt})
                </span>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-6 items-end pt-6">
          <div className="text-center">
            <div className="border-t border-slate-900 pt-1.5 font-bold text-xs text-slate-900">
              {config.scsoName || config.cashierName}
            </div>
            <div className="text-[10px] text-slate-500">SCSO-CASH / Chief Vault Custodian</div>
          </div>
          <div className="text-center">
            <div className="border-t border-slate-900 pt-1.5 font-bold text-xs text-slate-900">
              {config.managerName}
            </div>
            <div className="text-[10px] text-slate-500">Branch Manager / Supervisor</div>
          </div>
        </div>
      </div>
    </div>
  );
};
