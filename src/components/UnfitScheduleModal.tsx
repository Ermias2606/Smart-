import React from 'react';
import { BranchConfig, DENOMINATIONS } from '../types';
import { formatETB } from '../utils/formatters';
import { gregorianToEthiopian } from '../utils/ethiopianDate';
import { Printer, X } from 'lucide-react';

interface UnfitScheduleModalProps {
  date: string;
  config: BranchConfig;
  unfitData: Record<string, { fit: number; counter: number; unfit: number }>;
  onClose: () => void;
}

export const UnfitScheduleModal: React.FC<UnfitScheduleModalProps> = ({
  date,
  config,
  unfitData,
  onClose,
}) => {
  const ethDate = gregorianToEthiopian(date);
  let grandUnfit = 0;

  const rows = DENOMINATIONS.map((d) => {
    const u = unfitData[d.id]?.unfit || 0;
    grandUnfit += u;
    return { d, unfit: u };
  }).filter((r) => r.unfit > 0);

  return (
    <div className="fixed inset-0 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden print:shadow-none print:border-none print:w-full print:m-0">
        <div className="flex justify-between items-center px-6 py-3 border-b border-slate-200 bg-slate-50 no-print">
          <div className="flex items-center gap-2">
            <span className="text-xl">🗂️</span>
            <h3 className="font-bold text-slate-800 text-sm">NBE Unfit / Mutilated Cash Repatriation Schedule</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white font-bold text-xs cursor-pointer"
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
                  NBE Clean Money Directive — Unfit / Soiled Cash Dispatch Schedule
                </h2>
                <div className="text-[11px] text-slate-600">
                  Branch: <strong>{config.branchName}</strong> ({config.branchCode}) | District: <strong>{config.district}</strong>
                </div>
              </div>
            </div>
            <div className="text-right text-[11px]">
              <div>Date: <span className="font-mono font-bold">{date}</span></div>
              <div className="text-amber-700 font-semibold">{ethDate}</div>
              <div className="text-[10px] text-slate-500 mt-1">NBE Dispatch Ref: NBE-SOIL-{date.replace(/-/g, '')}</div>
            </div>
          </div>

          <table className="w-full border-collapse border border-slate-300 text-xs mb-6">
            <thead>
              <tr className="bg-slate-900 text-white font-bold">
                <th className="p-2 text-left border-r border-slate-700">Denomination (ETB)</th>
                <th className="p-2 text-right">Mutilated / Soiled Amount Scheduled for Repatriation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rows.length > 0 ? (
                rows.map(({ d, unfit }) => (
                  <tr key={d.id}>
                    <td className="p-2 font-bold text-slate-800">ETB {d.l}</td>
                    <td className="p-2 text-right font-mono font-bold text-red-700">{formatETB(unfit)} ETB</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={2} className="p-4 text-center text-slate-400">
                    No mutilated or soiled cash logged for repatriation.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 font-black border-t-2 border-slate-900">
                <td className="p-2.5 font-bold">TOTAL DISPATCH TO NBE</td>
                <td className="p-2.5 text-right font-mono text-sm text-red-700">{formatETB(grandUnfit)} ETB</td>
              </tr>
            </tfoot>
          </table>

          <div className="grid grid-cols-2 gap-8 pt-8 border-t-2 border-slate-900 text-center text-xs">
            <div>
              <div className="h-10 flex items-end justify-center italic text-slate-700 font-serif">{config.cashierName}</div>
              <div className="border-t border-slate-900 pt-1 font-bold">{config.cashierName}</div>
              <div className="text-[10px] text-slate-500 uppercase">Vault Custodian / Cashier</div>
            </div>
            <div>
              <div className="h-10 flex items-end justify-center italic text-slate-700 font-serif">{config.managerName}</div>
              <div className="border-t border-slate-900 pt-1 font-bold">{config.managerName}</div>
              <div className="text-[10px] text-slate-500 uppercase">Branch Manager Approval</div>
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
