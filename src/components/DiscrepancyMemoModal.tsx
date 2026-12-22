import React from 'react';
import { BranchConfig, GLVoucherEntry } from '../types';
import { formatETB } from '../utils/formatters';
import { gregorianToEthiopian } from '../utils/ethiopianDate';
import { Printer, X, AlertTriangle } from 'lucide-react';

interface DiscrepancyMemoModalProps {
  date: string;
  config: BranchConfig;
  prevOpening: number;
  tellerDeposits: number;
  tellerWithdrawals: number;
  debitVouchers: number;
  creditVouchers: number;
  glClosing: number;
  physCount: number;
  variance: number;
  coreBankingGLBalance?: number | null;
  pendingTillCash?: number;
  vouchers?: GLVoucherEntry[];
  notes?: string;
  onClose: () => void;
}

export const DiscrepancyMemoModal: React.FC<DiscrepancyMemoModalProps> = ({
  date,
  config,
  prevOpening,
  tellerDeposits,
  tellerWithdrawals,
  debitVouchers,
  creditVouchers,
  glClosing,
  physCount,
  variance,
  coreBankingGLBalance,
  pendingTillCash = 0,
  vouchers = [],
  notes = '',
  onClose,
}) => {
  const ethDate = gregorianToEthiopian(date);
  const isShortage = variance < 0;

  return (
    <div className="printable-modal-backdrop fixed inset-0 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="printable-modal-card bg-white rounded-xl shadow-2xl max-w-2xl w-full border border-slate-300 overflow-hidden">
        <div className="flex justify-between items-center px-6 py-3 border-b border-slate-200 bg-slate-50 no-print">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            <h3 className="font-bold text-slate-800 text-sm">Cash Discrepancy &amp; Over/Short Investigation Memo</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-black text-amber-400 font-bold text-xs shadow transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button onClick={onClose} className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="printable-document p-8 font-sans text-slate-900 text-xs">
          <div className="border-b-2 border-slate-900 pb-3 mb-4">
            <div className="flex justify-between items-start gap-4">
              <div className="flex items-center gap-4">
                {config.logoUrl ? (
                  <img src={config.logoUrl} alt="Bank Logo" className="max-h-16 max-w-[140px] object-contain" />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-slate-950 flex items-center justify-center text-amber-500 font-black text-xl shadow">
                    S
                  </div>
                )}
                <div>
                  <h1 className="text-lg font-black text-slate-950 uppercase leading-none">
                    SIINQEE BANK (S.C) / BAANKII SIINQEE
                  </h1>
                  <h2 className="text-xs font-black text-red-700 uppercase tracking-wider mt-1">
                    Official Cash Discrepancy &amp; Over/Short Investigation Memo
                  </h2>
                  <div className="text-[11px] text-slate-700 font-semibold mt-0.5">
                    Branch: <strong className="text-slate-950">{config.branchName}</strong> (Code: {config.branchCode}) | District: <strong>{config.district}</strong>
                  </div>
                </div>
              </div>
              <div className="border border-slate-900 rounded p-2 text-right text-[11px] bg-slate-50 min-w-[200px]">
                <div className="font-bold text-slate-900">Date (G.C): <span className="font-mono">{date}</span></div>
                <div className="text-amber-900 font-bold text-[10px]">Date (E.C): {ethDate}</div>
                <div className="text-[9px] text-slate-500 font-mono mt-0.5 border-t border-slate-200 pt-0.5">
                  Ref: DSC-{date.replace(/-/g, '')}-{config.branchCode}
                </div>
              </div>
            </div>
          </div>

          <div className={`p-3 rounded-lg border-2 mb-4 font-black text-center text-xs uppercase ${
            isShortage ? 'bg-red-50 border-red-500 text-red-900' : 'bg-blue-50 border-blue-500 text-blue-900'
          }`}>
            DISCREPANCY DECLARATION: {isShortage ? 'CASH DEFICIT / SHORTAGE' : 'CASH SURPLUS / OVERAGE'} OF ETB {formatETB(Math.abs(variance))}
          </div>

          <table className="w-full border-collapse border border-slate-900 text-xs mb-6">
            <tbody>
              <tr className="border-b border-slate-300">
                <td className="p-2 font-semibold">Previous Opening Balance (Consolidated Vaults)</td>
                <td className="p-2 text-right font-mono font-bold">{formatETB(prevOpening)} ETB</td>
              </tr>
              <tr className="border-b border-slate-300 bg-emerald-50/40">
                <td className="p-2 font-semibold text-emerald-900">(+) Teller Cash Deposits (Total Inflow)</td>
                <td className="p-2 text-right font-mono font-bold text-emerald-900">+{formatETB(tellerDeposits)} ETB</td>
              </tr>
              <tr className="border-b border-slate-300 bg-red-50/40">
                <td className="p-2 font-semibold text-red-900">(-) Teller Cash Withdrawals (Total Outflow)</td>
                <td className="p-2 text-right font-mono font-bold text-red-900">-{formatETB(tellerWithdrawals)} ETB</td>
              </tr>
              <tr className="border-b border-slate-300">
                <td className="p-2 font-semibold">(+) Additional Debit Manual Vouchers</td>
                <td className="p-2 text-right font-mono font-bold">+{formatETB(debitVouchers)} ETB</td>
              </tr>
              <tr className="border-b border-slate-300">
                <td className="p-2 font-semibold">(-) Additional Credit Manual Vouchers</td>
                <td className="p-2 text-right font-mono font-bold">-{formatETB(creditVouchers)} ETB</td>
              </tr>
              <tr className="border-b-2 border-slate-900 bg-slate-100 font-bold">
                <td className="p-2.5 font-bold text-slate-950">= General Ledger (GL) Expected Closing Balance</td>
                <td className="p-2.5 text-right font-mono text-sm font-black">{formatETB(glClosing)} ETB</td>
              </tr>
              <tr className="border-b border-slate-300 bg-slate-50 font-bold">
                <td className="p-2 text-slate-950">Physical Vault Count (Verified Grand Total)</td>
                <td className="p-2 text-right font-mono text-sm text-blue-900 font-black">{formatETB(physCount)} ETB</td>
              </tr>
              <tr className={`font-black ${isShortage ? 'bg-red-100 text-red-950' : 'bg-blue-100 text-blue-950'}`}>
                <td className="p-2.5 text-xs uppercase">Total Reconciled Discrepancy (Physical Count - GL Closing)</td>
                <td className="p-2.5 text-right font-mono text-sm tabular-nums">{variance > 0 ? `+${formatETB(variance)}` : formatETB(variance)} ETB</td>
              </tr>
              {coreBankingGLBalance !== undefined && coreBankingGLBalance !== null && (
                <tr className="border-t border-slate-300 bg-slate-50">
                  <td className="p-2 font-semibold text-slate-700">Core Banking GL Statement Balance (Cross-Check)</td>
                  <td className="p-2 text-right font-mono font-bold tabular-nums text-slate-900">{formatETB(coreBankingGLBalance)} ETB</td>
                </tr>
              )}
              {Math.abs(pendingTillCash) > 0.01 && (
                <tr className="border-t border-slate-300 bg-amber-50/60">
                  <td className="p-2 font-semibold text-amber-900">Memo: Pending / Unreturned Teller Till Cash</td>
                  <td className="p-2 text-right font-mono font-bold tabular-nums text-amber-900">{formatETB(pendingTillCash)} ETB</td>
                </tr>
              )}
            </tbody>
          </table>

          {vouchers.length > 0 && (
            <div className="mb-5 avoid-break">
              <div className="font-bold text-slate-900 text-[11px] uppercase mb-1.5">Supporting Manual GL Vouchers ({vouchers.length})</div>
              <table className="w-full border-collapse border border-slate-300 text-[10.5px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-700">
                    <th className="p-1.5 text-left border border-slate-300">Ref</th>
                    <th className="p-1.5 text-left border border-slate-300">Type</th>
                    <th className="p-1.5 text-left border border-slate-300">Vault</th>
                    <th className="p-1.5 text-left border border-slate-300">Description</th>
                    <th className="p-1.5 text-right border border-slate-300">Amount (ETB)</th>
                  </tr>
                </thead>
                <tbody>
                  {vouchers.map((v) => (
                    <tr key={v.id}>
                      <td className="p-1.5 font-mono border border-slate-300">{v.refNo}</td>
                      <td className="p-1.5 border border-slate-300">{v.type}</td>
                      <td className="p-1.5 border border-slate-300 capitalize">{v.vault}</td>
                      <td className="p-1.5 border border-slate-300">{v.description}</td>
                      <td className="p-1.5 text-right font-mono tabular-nums font-bold border border-slate-300">
                        {v.type === 'DEBIT' ? '+' : '-'}{formatETB(v.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {notes && (
            <div className="mb-5 p-3 rounded border border-slate-300 bg-slate-50 text-[11px] avoid-break">
              <div className="font-bold text-slate-900 mb-0.5">Investigation Notes &amp; Remarks</div>
              <p className="text-slate-700 whitespace-pre-wrap">{notes}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-8 pt-6 border-t-2 border-slate-900 text-center text-xs avoid-break">
            <div>
              <div className="h-10 flex items-end justify-center italic text-slate-950 font-serif">{config.cashierName}</div>
              <div className="border-t border-slate-900 pt-1 font-bold">{config.cashierName}</div>
              <div className="text-[10px] text-slate-600 uppercase">Chief Cashier / Custodian Signature</div>
            </div>
            <div>
              <div className="h-10 flex items-end justify-center italic text-slate-950 font-serif">{config.managerName}</div>
              <div className="border-t border-slate-900 pt-1 font-bold">{config.managerName}</div>
              <div className="text-[10px] text-slate-600 uppercase">Branch Manager / Supervisor Approval</div>
            </div>
          </div>

          <div className="text-center text-[10px] text-slate-500 mt-6 pt-2 border-t border-slate-200 avoid-break">
            Siinqee Bank (S.C) Enterprise Suite v8.2 · © Ermi - All Rights Reserved
          </div>
        </div>
      </div>
    </div>
  );
};
