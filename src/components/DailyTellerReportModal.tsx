import React from 'react';
import { TellerRecord, BranchConfig, DENOMINATIONS } from '../types';
import { formatETB, round2 } from '../utils/formatters';
import { gregorianToEthiopian } from '../utils/ethiopianDate';
import { Printer, Download, X, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface DailyTellerReportModalProps {
  tellers: TellerRecord[];
  date: string;
  config: BranchConfig;
  onClose: () => void;
}

export const DailyTellerReportModal: React.FC<DailyTellerReportModalProps> = ({
  tellers,
  date,
  config,
  onClose,
}) => {
  const ethDate = gregorianToEthiopian(date);

  let totalAdv = 0;
  let totalDep = 0;
  let totalWdr = 0;
  let totalExp = 0;
  let totalTurn = 0;
  let discrepancies: { teller: TellerRecord; expected: number; variance: number }[] = [];

  tellers.forEach((t) => {
    const adv = t.advance || 0;
    const dep = t.deposits || 0;
    const wdr = t.withdrawals || 0;
    const tin = t.turnin || 0;
    const exp = round2(adv + dep - wdr);
    const variance = round2(tin - exp);

    totalAdv = round2(totalAdv + adv);
    totalDep = round2(totalDep + dep);
    totalWdr = round2(totalWdr + wdr);
    totalExp = round2(totalExp + exp);
    totalTurn = round2(totalTurn + tin);

    if (Math.abs(variance) > 0.01 || (tin === 0 && exp > 0)) {
      discrepancies.push({ teller: t, expected: exp, variance });
    }
  });

  const totalVariance = round2(totalTurn - totalExp);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center z-50 p-2 md:p-6 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl max-w-5xl w-full max-h-[95vh] flex flex-col overflow-hidden border border-slate-200 print:shadow-none print:max-h-none print:w-full print:border-none print:m-0">
        {/* Modal Toolbar - Hidden during print */}
        <div className="flex justify-between items-center px-6 py-3 border-b border-slate-200 bg-slate-50 no-print">
          <div className="flex items-center gap-2">
            <span className="text-xl">📄</span>
            <div>
              <h3 className="font-bold text-slate-800 text-sm">
                Daily Teller &amp; ATM Cash Transactions &amp; Variance Report
              </h3>
              <p className="text-[11px] text-slate-500">
                Official branch summary with closing balances, discrepancies, and GL flow
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs shadow transition cursor-pointer"
              title="Print or Save as PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Export PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Report Document Body */}
        <div className="p-6 md:p-8 overflow-y-auto flex-1 font-sans text-slate-800 print:p-0 print:overflow-visible" id="daily-teller-report-sheet">
          {/* Official Bank Header */}
          <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4 mb-5">
            <div className="flex items-center gap-4">
              {config.logoUrl ? (
                <img
                  src={config.logoUrl}
                  alt="Bank Logo"
                  className="max-h-16 max-w-[140px] object-contain"
                />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-slate-900 flex items-center justify-center text-amber-500 font-black text-2xl shadow">
                  S
                </div>
              )}
              <div>
                <h1 className="text-xl font-black tracking-tight text-slate-900 uppercase">
                  Siinqee Bank (S.C)
                </h1>
                <h2 className="text-xs font-bold text-amber-700 uppercase tracking-wider">
                  Daily Teller &amp; ATM Cash Clearing &amp; Discrepancy Report
                </h2>
                <div className="text-[11px] text-slate-600 mt-0.5 font-medium">
                  Branch: <strong className="text-slate-900">{config.branchName}</strong> ({config.branchCode}) | District: <strong>{config.district}</strong>
                </div>
              </div>
            </div>

            <div className="text-right text-xs">
              <div className="font-bold text-slate-800">
                Date (G.C): <span className="font-mono">{date}</span>
              </div>
              <div className="font-semibold text-amber-700 text-[11px]">
                {ethDate}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">
                Ref: TLR-CL-{date.replace(/-/g, '')}-{config.branchCode}
              </div>
            </div>
          </div>

          {/* KPI Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mb-5 text-center">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Terminals</div>
              <div className="text-base font-black font-mono text-slate-900 mt-0.5">{tellers.length}</div>
            </div>
            <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-2.5">
              <div className="text-[10px] font-bold text-amber-800 uppercase">Advances Out</div>
              <div className="text-base font-black font-mono text-amber-700 mt-0.5">{formatETB(totalAdv)}</div>
            </div>
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-2.5">
              <div className="text-[10px] font-bold text-emerald-800 uppercase">Customer In (+)</div>
              <div className="text-base font-black font-mono text-emerald-700 mt-0.5">+{formatETB(totalDep)}</div>
            </div>
            <div className="bg-red-50/70 border border-red-200 rounded-lg p-2.5">
              <div className="text-[10px] font-bold text-red-800 uppercase">Customer Out (-)</div>
              <div className="text-base font-black font-mono text-red-700 mt-0.5">-{formatETB(totalWdr)}</div>
            </div>
            <div className="bg-blue-50/70 border border-blue-200 rounded-lg p-2.5">
              <div className="text-[10px] font-bold text-blue-800 uppercase">Expected Closing</div>
              <div className="text-base font-black font-mono text-blue-800 mt-0.5">{formatETB(totalExp)}</div>
            </div>
            <div className="bg-slate-900 text-white rounded-lg p-2.5">
              <div className="text-[10px] font-bold text-amber-400 uppercase">Actual Return</div>
              <div className="text-base font-black font-mono text-amber-400 mt-0.5">{formatETB(totalTurn)}</div>
            </div>
          </div>

          {/* Transactions Table */}
          <div className="overflow-x-auto border border-slate-300 rounded-lg mb-5">
            <table className="w-full border-collapse text-[11px] text-left">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th className="p-2 border-r border-slate-700 font-bold">Terminal &amp; Operator</th>
                  <th className="p-2 border-r border-slate-700 font-bold text-center">Type / Vault</th>
                  <th className="p-2 border-r border-slate-700 font-bold text-right">Advance (Out)</th>
                  <th className="p-2 border-r border-slate-700 font-bold text-right text-emerald-300">Deposits (In)</th>
                  <th className="p-2 border-r border-slate-700 font-bold text-right text-red-300">Withdrawals (Out)</th>
                  <th className="p-2 border-r border-slate-700 font-bold text-right">Expected Closing</th>
                  <th className="p-2 border-r border-slate-700 font-bold text-right text-amber-300">Counted Return</th>
                  <th className="p-2 border-r border-slate-700 font-bold text-right">Till Variance</th>
                  <th className="p-2 font-bold text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {tellers.map((t, idx) => {
                  const adv = t.advance || 0;
                  const dep = t.deposits || 0;
                  const wdr = t.withdrawals || 0;
                  const tin = t.turnin || 0;
                  const exp = round2(adv + dep - wdr);
                  const variance = round2(tin - exp);
                  const hasDiscrepancy = Math.abs(variance) > 0.01;

                  return (
                    <tr key={idx} className={hasDiscrepancy ? 'bg-red-50/40' : idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}>
                      <td className="p-2 border-r border-slate-200 font-medium">
                        <div className="font-bold text-slate-900">{t.id}</div>
                        <div className="text-[10px] text-slate-500">{t.name}</div>
                        {t.notes && <div className="text-[9px] text-slate-400 italic">Note: {t.notes}</div>}
                      </td>
                      <td className="p-2 border-r border-slate-200 text-center font-bold">
                        <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] ${
                          t.type === 'ATM' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {t.type}
                        </span>
                        <span className={`inline-block ml-1 px-1.5 py-0.5 rounded text-[9px] ${
                          t.vault === 'ihsan' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-800'
                        }`}>
                          {t.vault.toUpperCase()}
                        </span>
                      </td>
                      <td className="p-2 border-r border-slate-200 text-right font-mono font-semibold">{formatETB(adv)}</td>
                      <td className="p-2 border-r border-slate-200 text-right font-mono font-semibold text-emerald-700">{formatETB(dep)}</td>
                      <td className="p-2 border-r border-slate-200 text-right font-mono font-semibold text-red-700">{formatETB(wdr)}</td>
                      <td className="p-2 border-r border-slate-200 text-right font-mono font-bold text-slate-900">{formatETB(exp)}</td>
                      <td className="p-2 border-r border-slate-200 text-right font-mono font-bold text-amber-800">{formatETB(tin)}</td>
                      <td className={`p-2 border-r border-slate-200 text-right font-mono font-black ${
                        variance < -0.01
                          ? 'text-red-700'
                          : variance > 0.01
                          ? 'text-blue-700'
                          : 'text-emerald-700'
                      }`}>
                        {variance > 0 ? `+${formatETB(variance)}` : formatETB(variance)}
                      </td>
                      <td className="p-2 text-center text-[10px] font-bold">
                        {t.syncedToVault ? (
                          <span className="text-emerald-700">✓ Synced ({t.syncedVault.toUpperCase()})</span>
                        ) : t.verified ? (
                          <span className="text-blue-700">✓ Verified</span>
                        ) : (
                          <span className="text-amber-700">⏳ Pending</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-900 text-white font-bold border-t-2 border-slate-900">
                  <td className="p-2.5 font-bold" colSpan={2}>
                    TOTALS ({tellers.length} TERMINALS)
                  </td>
                  <td className="p-2.5 text-right font-mono text-amber-400">{formatETB(totalAdv)}</td>
                  <td className="p-2.5 text-right font-mono text-emerald-400">+{formatETB(totalDep)}</td>
                  <td className="p-2.5 text-right font-mono text-red-400">-{formatETB(totalWdr)}</td>
                  <td className="p-2.5 text-right font-mono text-white">{formatETB(totalExp)}</td>
                  <td className="p-2.5 text-right font-mono text-amber-400">{formatETB(totalTurn)}</td>
                  <td className={`p-2.5 text-right font-mono text-xs ${
                    totalVariance < -0.01
                      ? 'text-red-400'
                      : totalVariance > 0.01
                      ? 'text-blue-400'
                      : 'text-emerald-400'
                  }`}>
                    {totalVariance > 0 ? `+${formatETB(totalVariance)}` : formatETB(totalVariance)}
                  </td>
                  <td className="p-2.5 text-center text-[10px] text-slate-300">ETB Physical</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Discrepancies Details Section */}
          <div className="mb-6 p-4 rounded-lg border border-slate-300 bg-slate-50/70">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              {discrepancies.length > 0 ? (
                <>
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>Till Discrepancy &amp; Variance Audit Log ({discrepancies.length} Exceptions)</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Till Discrepancy Status: 100% Balanced (Zero Variances Detected)</span>
                </>
              )}
            </h4>

            {discrepancies.length > 0 ? (
              <div className="space-y-2 text-xs">
                {discrepancies.map((d, idx) => (
                  <div key={idx} className="flex justify-between items-center p-2 rounded bg-white border border-slate-200">
                    <div>
                      <span className="font-bold text-slate-900">{d.teller.id} ({d.teller.name})</span>
                      <span className="text-[11px] text-slate-500 ml-2">
                        Expected: {formatETB(d.expected)} ETB | Handover: {formatETB(d.teller.turnin)} ETB
                      </span>
                      {d.teller.notes && (
                        <div className="text-[10px] text-amber-800 font-semibold mt-0.5">
                          Remarks: {d.teller.notes}
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <span className={`font-mono font-bold text-xs ${
                        d.variance < 0 ? 'text-red-700 bg-red-50' : 'text-blue-700 bg-blue-50'
                      } px-2 py-0.5 rounded border ${
                        d.variance < 0 ? 'border-red-200' : 'border-blue-200'
                      }`}>
                        {d.variance < 0 ? `SHORT: -${formatETB(Math.abs(d.variance))} ETB` : `OVER: +${formatETB(d.variance)} ETB`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-slate-600">
                All teller balances tally completely with counted vault returns. No shortages or overages to declare.
              </p>
            )}
          </div>

          {/* Official Signatures Block */}
          <div className="grid grid-cols-3 gap-6 pt-6 border-t-2 border-slate-900 text-center text-xs">
            <div>
              <div className="h-12 flex items-end justify-center font-serif text-sm italic text-slate-800">
                {config.cashierName}
              </div>
              <div className="border-t border-slate-900 pt-1 font-bold text-slate-900">
                {config.cashierName}
              </div>
              <div className="text-[10px] text-slate-500 font-semibold uppercase">
                Chief Cashier / Vault Custodian
              </div>
            </div>

            <div>
              <div className="h-12 flex items-end justify-center font-serif text-sm italic text-slate-800">
                {config.scsoName || 'SCSO Cash Custodian'}
              </div>
              <div className="border-t border-slate-900 pt-1 font-bold text-slate-900">
                {config.scsoName || 'SCSO Cash Custodian'}
              </div>
              <div className="text-[10px] text-slate-500 font-semibold uppercase">
                SCSO-CASH (Sr. Customer Service Officer)
              </div>
            </div>

            <div>
              <div className="h-12 flex items-end justify-center font-serif text-sm italic text-slate-800">
                {config.managerName}
              </div>
              <div className="border-t border-slate-900 pt-1 font-bold text-slate-900">
                {config.managerName}
              </div>
              <div className="text-[10px] text-slate-500 font-semibold uppercase">
                Branch Manager / Operations Supervisor
              </div>
            </div>
          </div>

          <div className="text-center text-[10px] text-slate-400 mt-6 pt-2 border-t border-slate-100">
            Siinqee Bank (S.C) Enterprise Suite v8.2 · Generated automatically on {new Date().toLocaleString()} · © Ermi - All Rights Reserved
          </div>
        </div>
      </div>
    </div>
  );
};
