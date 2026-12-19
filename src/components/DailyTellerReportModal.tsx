import React, { useState } from 'react';
import { TellerRecord, BranchConfig } from '../types';
import { formatETB, round2 } from '../utils/formatters';
import { gregorianToEthiopian } from '../utils/ethiopianDate';
import { Printer, Download, X, AlertTriangle, CheckCircle2, FileSpreadsheet, Layout } from 'lucide-react';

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
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const ethDate = gregorianToEthiopian(date);

  let totalAdv = 0;
  let totalDep = 0;
  let totalWdr = 0;
  let totalExp = 0;
  let totalTurn = 0;
  const discrepancies: { teller: TellerRecord; expected: number; variance: number }[] = [];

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

  const handleExportCSV = () => {
    const headers = [
      'Terminal ID',
      'Custodian / Operator',
      'Terminal Type',
      'Target Vault',
      'Opening Advance (ETB)',
      'Cash Deposits In (ETB)',
      'Cash Withdrawals Out (ETB)',
      'Expected Closing (ETB)',
      'Counted Closing Return (ETB)',
      'Till Variance (ETB)',
      'Sync Status',
      'Remarks',
    ];

    const rows = tellers.map((t) => {
      const exp = round2((t.advance || 0) + (t.deposits || 0) - (t.withdrawals || 0));
      const variance = round2((t.turnin || 0) - exp);
      return [
        `"${t.id}"`,
        `"${t.name}"`,
        `"${t.type}"`,
        `"${(t.vault || 'conv').toUpperCase()}"`,
        t.advance || 0,
        t.deposits || 0,
        t.withdrawals || 0,
        exp,
        t.turnin || 0,
        variance,
        `"${t.syncedToVault ? 'Synced' : t.verified ? 'Verified' : 'Pending'}"`,
        `"${(t.notes || '').replace(/"/g, '""')}"`,
      ].join(',');
    });

    const summaryRow = [
      '"TOTALS"',
      `"${tellers.length} Terminals"`,
      '""',
      '""',
      totalAdv,
      totalDep,
      totalWdr,
      totalExp,
      totalTurn,
      totalVariance,
      '""',
      '""',
    ].join(',');

    const csvContent = [
      `"SIINQEE BANK (S.C) - DAILY TELLER & ATM TRANSACTIONS CLEARING REPORT"`,
      `"Branch:","${config.branchName} (${config.branchCode})"`,
      `"Date:","${date} (${ethDate})"`,
      '',
      headers.join(','),
      ...rows,
      summaryRow,
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `Siinqee_Teller_Report_${date}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="printable-modal-backdrop fixed inset-0 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center z-50 p-2 md:p-6 overflow-y-auto">
      <div
        className={`printable-modal-card bg-white rounded-xl shadow-2xl w-full max-h-[96vh] flex flex-col overflow-hidden border border-slate-300 ${
          orientation === 'landscape' ? 'max-w-6xl' : 'max-w-4xl'
        }`}
      >
        {/* Modal Toolbar - Strictly Hidden During Print */}
        <div className="flex flex-wrap justify-between items-center px-6 py-3 border-b border-slate-200 bg-slate-50 no-print gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">📄</span>
            <div>
              <h3 className="font-bold text-slate-800 text-sm">
                Daily Teller &amp; ATM Cash Clearing &amp; Discrepancy Report
              </h3>
              <p className="text-[11px] text-slate-500">
                Official branch summary with closing balances, discrepancies, and GL flow
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Page Orientation Selector */}
            <div className="flex items-center bg-slate-200 rounded-lg p-0.5 border border-slate-300 text-xs">
              <button
                type="button"
                onClick={() => setOrientation('landscape')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-bold transition cursor-pointer ${
                  orientation === 'landscape' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Landscape format recommended for wide 9-column financial tables"
              >
                <Layout className="w-3.5 h-3.5 rotate-90" />
                <span>Landscape (Recommended)</span>
              </button>
              <button
                type="button"
                onClick={() => setOrientation('portrait')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-bold transition cursor-pointer ${
                  orientation === 'portrait' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layout className="w-3.5 h-3.5" />
                <span>Portrait</span>
              </button>
            </div>

            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow transition cursor-pointer"
              title="Download Data as Excel CSV Spreadsheet"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-black text-amber-400 font-bold text-xs shadow transition cursor-pointer"
              title="Print or Save as high-resolution PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>

            <button
              onClick={onClose}
              className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition cursor-pointer ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div
          id="daily-teller-report-sheet"
          className={`printable-document p-6 md:p-8 overflow-y-auto flex-1 font-sans text-slate-900 ${
            orientation === 'landscape' ? 'print-landscape' : ''
          }`}
        >
          {/* Official Bank Header */}
          <div className="border-b-2 border-slate-900 pb-3 mb-4">
            <div className="flex justify-between items-start gap-4">
              <div className="flex items-center gap-4">
                {config.logoUrl ? (
                  <img
                    src={config.logoUrl}
                    alt="Bank Logo"
                    className="max-h-16 max-w-[150px] object-contain"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-slate-950 flex items-center justify-center text-amber-500 font-black text-2xl shadow">
                    S
                  </div>
                )}
                <div>
                  <h1 className="text-xl font-black tracking-tight text-slate-950 uppercase leading-none">
                    SIINQEE BANK (S.C) / BAANKII SIINQEE
                  </h1>
                  <h2 className="text-xs font-black text-amber-800 uppercase tracking-wider mt-1">
                    Daily Teller &amp; ATM Cash Clearing &amp; Discrepancy Statement
                  </h2>
                  <div className="text-[11px] text-slate-700 mt-0.5 font-semibold">
                    Branch: <strong className="text-slate-950">{config.branchName}</strong> (Code: {config.branchCode}) | District: <strong>{config.district}</strong>
                  </div>
                </div>
              </div>

              {/* Bank Metadata Stamp Box */}
              <div className="border border-slate-900 rounded p-2 text-right text-[11px] bg-slate-50 min-w-[200px]">
                <div className="font-bold text-slate-900">
                  Date (G.C): <span className="font-mono">{date}</span>
                </div>
                <div className="font-bold text-amber-900 text-[10px]">
                  Date (E.C): {ethDate}
                </div>
                <div className="text-[9px] text-slate-500 font-mono mt-0.5 border-t border-slate-200 pt-0.5">
                  Doc Ref: TLR-CL-{date.replace(/-/g, '')}-{config.branchCode}
                </div>
              </div>
            </div>
          </div>

          {/* KPI Summary Cards Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 mb-4 text-center avoid-break">
            <div className="border border-slate-400 rounded p-2 bg-slate-50">
              <div className="text-[9px] font-bold text-slate-600 uppercase">Terminals</div>
              <div className="text-sm font-black font-mono text-slate-950 mt-0.5">{tellers.length}</div>
            </div>
            <div className="border border-slate-400 rounded p-2 bg-amber-50/70">
              <div className="text-[9px] font-bold text-amber-900 uppercase">Advances Out</div>
              <div className="text-sm font-black font-mono text-amber-900 mt-0.5">{formatETB(totalAdv)}</div>
            </div>
            <div className="border border-slate-400 rounded p-2 bg-emerald-50/70">
              <div className="text-[9px] font-bold text-emerald-900 uppercase">Customer In (+)</div>
              <div className="text-sm font-black font-mono text-emerald-900 mt-0.5">+{formatETB(totalDep)}</div>
            </div>
            <div className="border border-slate-400 rounded p-2 bg-red-50/70">
              <div className="text-[9px] font-bold text-red-900 uppercase">Customer Out (-)</div>
              <div className="text-sm font-black font-mono text-red-900 mt-0.5">-{formatETB(totalWdr)}</div>
            </div>
            <div className="border border-slate-400 rounded p-2 bg-blue-50/70">
              <div className="text-[9px] font-bold text-blue-900 uppercase">Expected Closing</div>
              <div className="text-sm font-black font-mono text-blue-950 mt-0.5">{formatETB(totalExp)}</div>
            </div>
            <div className="border border-slate-900 rounded p-2 bg-slate-900 text-white">
              <div className="text-[9px] font-bold text-amber-400 uppercase">Actual Turn-in</div>
              <div className="text-sm font-black font-mono text-amber-400 mt-0.5">{formatETB(totalTurn)}</div>
            </div>
          </div>

          {/* Transactions Table - Clean, High Contrast, Tabular Numbers */}
          <div className="border border-slate-900 rounded overflow-hidden mb-4">
            <table className="w-full border-collapse text-[11px] text-left">
              <thead>
                <tr className="bg-slate-900 text-white text-[10px] uppercase font-bold border-b border-slate-900">
                  <th className="p-2 border-r border-slate-700">Terminal &amp; Custodian</th>
                  <th className="p-2 border-r border-slate-700 text-center">Type / Vault</th>
                  <th className="p-2 border-r border-slate-700 text-right">Advance (Out)</th>
                  <th className="p-2 border-r border-slate-700 text-right text-emerald-300">Deposits (In)</th>
                  <th className="p-2 border-r border-slate-700 text-right text-red-300">Withdrawals (Out)</th>
                  <th className="p-2 border-r border-slate-700 text-right">Expected Closing</th>
                  <th className="p-2 border-r border-slate-700 text-right text-amber-300">Counted Return</th>
                  <th className="p-2 border-r border-slate-700 text-right">Till Variance</th>
                  <th className="p-2 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300 font-mono text-[10.5px]">
                {tellers.map((t, idx) => {
                  const adv = t.advance || 0;
                  const dep = t.deposits || 0;
                  const wdr = t.withdrawals || 0;
                  const tin = t.turnin || 0;
                  const exp = round2(adv + dep - wdr);
                  const variance = round2(tin - exp);
                  const hasDiscrepancy = Math.abs(variance) > 0.01;

                  return (
                    <tr key={idx} className={hasDiscrepancy ? 'bg-red-50/60 font-semibold' : idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}>
                      <td className="p-2 border-r border-slate-300 font-sans">
                        <div className="font-bold text-slate-950">{t.id} - {t.name}</div>
                        {t.notes && <div className="text-[9px] text-slate-500 italic">Notes: {t.notes}</div>}
                      </td>
                      <td className="p-2 border-r border-slate-300 text-center font-sans font-bold text-[9.5px]">
                        <span className="px-1.5 py-0.2 rounded border border-slate-400">
                          {t.type} / {(t.vault || 'conv').toUpperCase()}
                        </span>
                      </td>
                      <td className="p-2 border-r border-slate-300 text-right font-bold text-slate-800">{formatETB(adv)}</td>
                      <td className="p-2 border-r border-slate-300 text-right font-bold text-emerald-800">{formatETB(dep)}</td>
                      <td className="p-2 border-r border-slate-300 text-right font-bold text-red-800">{formatETB(wdr)}</td>
                      <td className="p-2 border-r border-slate-300 text-right font-black text-slate-950">{formatETB(exp)}</td>
                      <td className="p-2 border-r border-slate-300 text-right font-black text-amber-950">{formatETB(tin)}</td>
                      <td className={`p-2 border-r border-slate-300 text-right font-black ${
                        variance < -0.01 ? 'text-red-700' : variance > 0.01 ? 'text-blue-800' : 'text-emerald-700'
                      }`}>
                        {variance > 0 ? `+${formatETB(variance)}` : formatETB(variance)}
                      </td>
                      <td className="p-2 text-center font-sans font-bold text-[9.5px]">
                        {t.syncedToVault ? (
                          <span className="text-emerald-800">✓ Synced</span>
                        ) : t.verified ? (
                          <span className="text-blue-800">✓ Verified</span>
                        ) : (
                          <span className="text-amber-800">⏳ Pending</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-900 text-white font-bold border-t-2 border-slate-950 font-mono text-[11px]">
                  <td className="p-2.5 font-sans font-bold" colSpan={2}>
                    TOTALS ({tellers.length} TERMINALS)
                  </td>
                  <td className="p-2.5 text-right font-mono text-amber-300 border-r border-slate-700">{formatETB(totalAdv)}</td>
                  <td className="p-2.5 text-right font-mono text-emerald-300 border-r border-slate-700">+{formatETB(totalDep)}</td>
                  <td className="p-2.5 text-right font-mono text-red-300 border-r border-slate-700">-{formatETB(totalWdr)}</td>
                  <td className="p-2.5 text-right font-mono text-white border-r border-slate-700">{formatETB(totalExp)}</td>
                  <td className="p-2.5 text-right font-mono text-amber-300 border-r border-slate-700">{formatETB(totalTurn)}</td>
                  <td className={`p-2.5 text-right font-mono text-xs border-r border-slate-700 ${
                    totalVariance < -0.01 ? 'text-red-300' : totalVariance > 0.01 ? 'text-blue-300' : 'text-emerald-300'
                  }`}>
                    {totalVariance > 0 ? `+${formatETB(totalVariance)}` : formatETB(totalVariance)}
                  </td>
                  <td className="p-2.5 text-center font-sans text-[10px] text-slate-300">ETB Currency</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Discrepancies Details Section */}
          <div className="mb-5 p-3 rounded-lg border border-slate-400 bg-slate-50 avoid-break">
            <h4 className="text-[11px] font-bold text-slate-900 uppercase tracking-wide mb-1.5 flex items-center gap-1.5">
              {discrepancies.length > 0 ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                  <span>Audit Discrepancies &amp; Till Variances ({discrepancies.length} Exceptions Declared)</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Till Verification Status: 100% Balanced (Zero Variances Declared)</span>
                </>
              )}
            </h4>

            {discrepancies.length > 0 ? (
              <div className="space-y-1.5 text-xs">
                {discrepancies.map((d, idx) => (
                  <div key={idx} className="flex justify-between items-center p-2 rounded bg-white border border-slate-300">
                    <div>
                      <span className="font-bold text-slate-900">{d.teller.id} ({d.teller.name})</span>
                      <span className="text-[11px] text-slate-600 ml-2">
                        Expected: {formatETB(d.expected)} ETB | Handover: {formatETB(d.teller.turnin)} ETB
                      </span>
                      {d.teller.notes && (
                        <div className="text-[10px] text-amber-900 font-semibold mt-0.5">
                          Supervisor Notes: {d.teller.notes}
                        </div>
                      )}
                    </div>
                    <div>
                      <span className={`font-mono font-bold text-xs ${
                        d.variance < 0 ? 'text-red-800 bg-red-50' : 'text-blue-800 bg-blue-50'
                      } px-2 py-0.5 rounded border border-slate-300`}>
                        {d.variance < 0 ? `DEFICIT: -${formatETB(Math.abs(d.variance))} ETB` : `SURPLUS: +${formatETB(d.variance)} ETB`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[10.5px] text-slate-600">
                All teller balances tally completely with counted physical vault returns. Certified for end-of-day GL reconciliation.
              </p>
            )}
          </div>

          {/* Official 3-Tier Signatures Block */}
          <div className="grid grid-cols-3 gap-6 pt-5 border-t-2 border-slate-900 text-center text-xs avoid-break">
            <div>
              <div className="h-10 flex items-end justify-center font-serif text-sm italic text-slate-900">
                {config.cashierName}
              </div>
              <div className="border-t border-slate-900 pt-1 font-bold text-slate-950">
                {config.cashierName}
              </div>
              <div className="text-[10px] text-slate-600 font-semibold uppercase">
                Chief Cashier / Vault Custodian
              </div>
            </div>

            <div>
              <div className="h-10 flex items-end justify-center font-serif text-sm italic text-slate-900">
                {config.scsoName || 'SCSO Cash Custodian'}
              </div>
              <div className="border-t border-slate-900 pt-1 font-bold text-slate-950">
                {config.scsoName || 'SCSO Cash Custodian'}
              </div>
              <div className="text-[10px] text-slate-600 font-semibold uppercase">
                SCSO-CASH (Sr. Customer Service Officer)
              </div>
            </div>

            <div>
              <div className="h-10 flex items-end justify-center font-serif text-sm italic text-slate-900">
                {config.managerName}
              </div>
              <div className="border-t border-slate-900 pt-1 font-bold text-slate-950">
                {config.managerName}
              </div>
              <div className="text-[10px] text-slate-600 font-semibold uppercase">
                Branch Manager / Operations Supervisor
              </div>
            </div>
          </div>

          {/* Document Footer with Official Trademark Notice */}
          <div className="text-center text-[10px] text-slate-500 mt-5 pt-2 border-t border-slate-200 avoid-break">
            Siinqee Bank (S.C) Enterprise Suite v8.2 · Official Statement Generated on {new Date().toLocaleString()} · © Ermi - All Rights Reserved
          </div>
        </div>
      </div>
    </div>
  );
};
