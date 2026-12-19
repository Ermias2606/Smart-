import React from 'react';
import { BranchConfig, DENOMINATIONS } from '../types';
import { formatETB } from '../utils/formatters';
import { gregorianToEthiopian } from '../utils/ethiopianDate';
import { Printer, X, FileSpreadsheet } from 'lucide-react';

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

  const handleExportCSV = () => {
    const csvRows = [
      `"SIINQEE BANK (S.C) - NBE UNFIT / MUTILATED CASH DISPATCH SCHEDULE"`,
      `"Branch:","${config.branchName} (${config.branchCode})"`,
      `"Date:","${date} (${ethDate})"`,
      '',
      `"Denomination (ETB)","Mutilated / Soiled Amount (ETB)"`,
      ...rows.map(({ d, unfit }) => `"ETB ${d.l}",${unfit}`),
      `"TOTAL DISPATCH TO NBE",${grandUnfit}`,
    ];

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `Siinqee_NBE_Unfit_Schedule_${date}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="printable-modal-backdrop fixed inset-0 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="printable-modal-card bg-white rounded-xl shadow-2xl max-w-2xl w-full border border-slate-300 overflow-hidden">
        <div className="flex justify-between items-center px-6 py-3 border-b border-slate-200 bg-slate-50 no-print">
          <div className="flex items-center gap-2">
            <span className="text-xl">🗂️</span>
            <h3 className="font-bold text-slate-800 text-sm">NBE Unfit / Mutilated Cash Repatriation Schedule</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-800 text-white font-bold text-xs shadow transition cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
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
                    NBE Clean Money Directive — Unfit / Soiled Cash Dispatch Schedule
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
                  NBE Ref: NBE-SOIL-{date.replace(/-/g, '')}
                </div>
              </div>
            </div>
          </div>

          <table className="w-full border-collapse border border-slate-900 text-xs mb-6">
            <thead>
              <tr className="bg-slate-900 text-white font-bold border-b border-slate-900">
                <th className="p-2 text-left border-r border-slate-700">Denomination (ETB)</th>
                <th className="p-2 text-right">Mutilated / Soiled Amount Scheduled for Repatriation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300 font-mono">
              {rows.length > 0 ? (
                rows.map(({ d, unfit }) => (
                  <tr key={d.id}>
                    <td className="p-2 font-sans font-bold text-slate-950 border-r border-slate-300">ETB {d.l}</td>
                    <td className="p-2 text-right font-bold text-red-800">{formatETB(unfit)} ETB</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={2} className="p-6 text-center text-slate-500 font-sans">
                    No mutilated or soiled cash logged for repatriation.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 font-black border-t-2 border-slate-900 font-mono">
                <td className="p-2.5 font-sans font-bold">TOTAL DISPATCH TO NBE</td>
                <td className="p-2.5 text-right text-sm text-red-900 font-black">{formatETB(grandUnfit)} ETB</td>
              </tr>
            </tfoot>
          </table>

          <div className="grid grid-cols-2 gap-8 pt-6 border-t-2 border-slate-900 text-center text-xs avoid-break">
            <div>
              <div className="h-10 flex items-end justify-center italic text-slate-950 font-serif">{config.cashierName}</div>
              <div className="border-t border-slate-900 pt-1 font-bold">{config.cashierName}</div>
              <div className="text-[10px] text-slate-600 uppercase">Vault Custodian / Cashier</div>
            </div>
            <div>
              <div className="h-10 flex items-end justify-center italic text-slate-950 font-serif">{config.managerName}</div>
              <div className="border-t border-slate-900 pt-1 font-bold">{config.managerName}</div>
              <div className="text-[10px] text-slate-600 uppercase">Branch Manager Approval</div>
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
