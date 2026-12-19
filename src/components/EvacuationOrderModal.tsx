import React from 'react';
import { BranchConfig } from '../types';
import { formatETB } from '../utils/formatters';
import { gregorianToEthiopian } from '../utils/ethiopianDate';
import { Printer, X, ShieldAlert } from 'lucide-react';

interface EvacuationOrderModalProps {
  date: string;
  config: BranchConfig;
  physicalCount: number;
  excessAmount: number;
  onClose: () => void;
}

export const EvacuationOrderModal: React.FC<EvacuationOrderModalProps> = ({
  date,
  config,
  physicalCount,
  excessAmount,
  onClose,
}) => {
  const ethDate = gregorianToEthiopian(date);

  return (
    <div className="printable-modal-backdrop fixed inset-0 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="printable-modal-card bg-white rounded-xl shadow-2xl max-w-2xl w-full border border-slate-300 overflow-hidden">
        <div className="flex justify-between items-center px-6 py-3 border-b border-slate-200 bg-slate-50 no-print">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-red-600" />
            <h3 className="font-bold text-slate-800 text-sm">Emergency Cash Evacuation &amp; Transit Escort Order</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white font-bold text-xs shadow transition cursor-pointer"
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
                    Urgent Cash Evacuation &amp; Transit Escort Dispatch Order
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
                  Ref: EVAC-{date.replace(/-/g, '')}-{config.branchCode}
                </div>
              </div>
            </div>
          </div>

          <div className="p-3 bg-red-50 border-2 border-red-500 rounded-lg text-red-950 text-xs mb-4 leading-relaxed font-medium">
            <strong>OFFICIAL DISPATCH NOTICE TO HEAD OFFICE TREASURY &amp; CASH MANAGEMENT:</strong><br />
            Physical vault cash count has exceeded the authorized branch insurance holding limit. Requesting armed transit police escort to evacuate excess currency to the designated cash hub immediately.
          </div>

          <table className="w-full border-collapse border border-slate-900 text-xs mb-6">
            <tbody>
              <tr className="border-b border-slate-300">
                <td className="p-2.5 font-semibold">Authorized Branch Insured Holding Limit</td>
                <td className="p-2.5 text-right font-mono font-bold text-slate-900">{formatETB(config.insuranceLimit)} ETB</td>
              </tr>
              <tr className="border-b border-slate-300 bg-slate-50">
                <td className="p-2.5 font-semibold text-slate-950">Current Physical Cash Counted in Safe/Vault</td>
                <td className="p-2.5 text-right font-mono font-black text-slate-950">{formatETB(physicalCount)} ETB</td>
              </tr>
              <tr className="bg-red-100 text-red-950 font-black">
                <td className="p-2.5 uppercase text-xs">Excess Currency Requiring Immediate Evacuation</td>
                <td className="p-2.5 text-right font-mono text-sm">{formatETB(excessAmount)} ETB</td>
              </tr>
            </tbody>
          </table>

          <div className="grid grid-cols-2 gap-8 pt-6 border-t-2 border-slate-900 text-center text-xs avoid-break">
            <div>
              <div className="h-10 flex items-end justify-center italic text-slate-950 font-serif">{config.cashierName}</div>
              <div className="border-t border-slate-900 pt-1 font-bold">{config.cashierName}</div>
              <div className="text-[10px] text-slate-600 uppercase">Chief Cashier / Vault Custodian</div>
            </div>
            <div>
              <div className="h-10 flex items-end justify-center italic text-slate-950 font-serif">{config.managerName}</div>
              <div className="border-t border-slate-900 pt-1 font-bold">{config.managerName}</div>
              <div className="text-[10px] text-slate-600 uppercase">Branch Manager / Operations Supervisor Approval</div>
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
