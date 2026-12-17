import React from 'react';
import { BranchConfig } from '../types';
import { formatETB } from '../utils/formatters';
import { gregorianToEthiopian } from '../utils/ethiopianDate';
import { Printer, X } from 'lucide-react';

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
  onClose,
}) => {
  const ethDate = gregorianToEthiopian(date);
  const isShortage = variance < 0;

  return (
    <div className="fixed inset-0 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden print:shadow-none print:border-none print:w-full print:m-0">
        <div className="flex justify-between items-center px-6 py-3 border-b border-slate-200 bg-slate-50 no-print">
          <div className="flex items-center gap-2">
            <span className="text-xl">⚠️</span>
            <h3 className="font-bold text-slate-800 text-sm">Cash Discrepancy &amp; Over/Short Investigation Memo</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Export PDF</span>
            </button>
            <button onClick={onClose} className="p-1 rounded text-slate-400 hover:text-slate-700">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-8 font-sans text-slate-800 text-xs">
          <div className="flex justify-between items-start border-b-2 border-slate-900 pb-3 mb-4">
            <div className="flex items-center gap-3">
              {config.logoUrl ? (
                <img src={config.logoUrl} alt="Bank Logo" className="max-h-14 max-w-[120px] object-contain" />
              ) : (
                <div className="w-12 h-12 rounded bg-slate-900 flex items-center justify-center text-amber-500 font-black text-xl">S</div>
              )}
              <div>
                <h1 className="text-lg font-black text-slate-900 uppercase">Siinqee Bank (S.C)</h1>
                <h2 className="text-xs font-bold text-red-700 uppercase tracking-wider">
                  Official Cash Discrepancy / Over-Short Investigation Voucher
                </h2>
                <div className="text-[11px] text-slate-600">
                  Branch: <strong>{config.branchName}</strong> ({config.branchCode}) | District: <strong>{config.district}</strong>
                </div>
              </div>
            </div>
            <div className="text-right text-[11px]">
              <div>Date: <span className="font-mono font-bold">{date}</span></div>
              <div className="text-amber-700 font-semibold">{ethDate}</div>
              <div className="text-[10px] text-slate-500 mt-1">Ref: DSC-{date.replace(/-/g, '')}-{config.branchCode}</div>
            </div>
          </div>

          <div className={`p-3 rounded-lg border mb-4 font-bold text-center ${
            isShortage ? 'bg-red-50 border-red-300 text-red-800' : 'bg-blue-50 border-blue-300 text-blue-800'
          }`}>
            DISCREPANCY NATURE: {isShortage ? 'CASH DEFICIT / SHORTAGE' : 'CASH SURPLUS / OVERAGE'} OF ETB {formatETB(Math.abs(variance))}
          </div>

          <table className="w-full border-collapse border border-slate-300 text-xs mb-6">
            <tbody>
              <tr className="border-b border-slate-200">
                <td className="p-2 font-medium">Previous Opening Balance (Consolidated Vaults)</td>
                <td className="p-2 text-right font-mono font-bold">{formatETB(prevOpening)} ETB</td>
              </tr>
              <tr className="border-b border-slate-200 bg-emerald-50/40">
                <td className="p-2 font-medium text-emerald-800">(+) Teller Cash Deposits (Total Inflow)</td>
                <td className="p-2 text-right font-mono font-bold text-emerald-800">+{formatETB(tellerDeposits)} ETB</td>
              </tr>
              <tr className="border-b border-slate-200 bg-red-50/40">
                <td className="p-2 font-medium text-red-800">(-) Teller Cash Withdrawals (Total Outflow)</td>
                <td className="p-2 text-right font-mono font-bold text-red-800">-{formatETB(tellerWithdrawals)} ETB</td>
              </tr>
              <tr className="border-b border-slate-200">
                <td className="p-2 font-medium">(+) Additional Debit Manual Vouchers</td>
                <td className="p-2 text-right font-mono font-bold">+{formatETB(debitVouchers)} ETB</td>
              </tr>
              <tr className="border-b border-slate-200">
                <td className="p-2 font-medium">(-) Additional Credit Manual Vouchers</td>
                <td className="p-2 text-right font-mono font-bold">-{formatETB(creditVouchers)} ETB</td>
              </tr>
              <tr className="border-b-2 border-slate-900 bg-slate-100 font-bold">
                <td className="p-2.5 font-bold">= General Ledger (GL) Expected Closing Balance</td>
                <td className="p-2.5 text-right font-mono text-sm">{formatETB(glClosing)} ETB</td>
              </tr>
              <tr className="border-b border-slate-200 bg-slate-50 font-bold">
                <td className="p-2">Physical Vault Count (Verified Grand Total)</td>
                <td className="p-2 text-right font-mono text-sm text-blue-900">{formatETB(physCount)} ETB</td>
              </tr>
              <tr className={`font-black ${isShortage ? 'bg-red-100 text-red-900' : 'bg-blue-100 text-blue-900'}`}>
                <td className="p-2.5 text-sm uppercase">Total Discrepancy (Physical Count - GL Closing)</td>
                <td className="p-2.5 text-right font-mono text-base">{variance > 0 ? `+${formatETB(variance)}` : formatETB(variance)} ETB</td>
              </tr>
            </tbody>
          </table>

          <div className="grid grid-cols-2 gap-8 pt-8 border-t-2 border-slate-900 text-center text-xs">
            <div>
              <div className="h-10 flex items-end justify-center italic text-slate-700 font-serif">{config.cashierName}</div>
              <div className="border-t border-slate-900 pt-1 font-bold">{config.cashierName}</div>
              <div className="text-[10px] text-slate-500 uppercase">Chief Cashier / Custodian Signature</div>
            </div>
            <div>
              <div className="h-10 flex items-end justify-center italic text-slate-700 font-serif">{config.managerName}</div>
              <div className="border-t border-slate-900 pt-1 font-bold">{config.managerName}</div>
              <div className="text-[10px] text-slate-500 uppercase">Branch Manager / Supervisor Approval</div>
            </div>
          </div>

          <div className="text-center text-[10px] text-slate-400 mt-6 pt-2 border-t border-slate-100">
            Siinqee Bank (S.C) Enterprise Suite v8.2 · © Ermi - All Rights Reserved
          </div>
        </div>
      </div>
    </div>
  );
};
