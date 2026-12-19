import React, { useState } from 'react';
import { TellerRecord, BranchConfig, DENOMINATIONS } from '../types';
import { formatETB, round2 } from '../utils/formatters';
import { gregorianToEthiopian } from '../utils/ethiopianDate';
import { SignaturePad } from './SignaturePad';
import { Printer, X, Check, Save, FileSpreadsheet, ShieldCheck } from 'lucide-react';

interface CashHandoverModalProps {
  teller: TellerRecord;
  tellerIndex: number;
  date: string;
  config: BranchConfig;
  onUpdateSignatures: (index: number, tellerSig: string, scsoSig: string) => void;
  onClose: () => void;
}

export const CashHandoverModal: React.FC<CashHandoverModalProps> = ({
  teller,
  tellerIndex,
  date,
  config,
  onUpdateSignatures,
  onClose,
}) => {
  const [tellerSignature, setTellerSignature] = useState(teller.tellerSignature || '');
  const [scsoSignature, setScsoSignature] = useState(teller.scsoSignature || '');
  const [isSaved, setIsSaved] = useState(false);

  const ethDate = gregorianToEthiopian(date);
  const adv = teller.advance || 0;
  const dep = teller.deposits || 0;
  const wdr = teller.withdrawals || 0;
  const tin = teller.turnin || 0;
  const exp = round2(adv + dep - wdr);
  const variance = round2(tin - exp);

  // Compute Denomination breakdown subtotals for Closing Return
  const retDenoms = teller.turninDenoms || {};
  let totalBunAmt = 0;
  let totalPetAmt = 0;

  const denomRows = DENOMINATIONS.map((d) => {
    const entry = retDenoms[d.id] || { bundles: 0, bricks: 0, loose: 0 };
    const bun = entry.bundles || 0;
    const brk = entry.bricks || 0;
    const lse = entry.loose || 0;
    const bunAmt = round2(bun * 1000 * d.val);
    const petAmt = round2(((brk * 100) + lse) * d.val);
    const rowTot = round2(bunAmt + petAmt);
    totalBunAmt = round2(totalBunAmt + bunAmt);
    totalPetAmt = round2(totalPetAmt + petAmt);
    return { d, bun, brk, lse, bunAmt, petAmt, rowTot };
  });

  const totalHandoverCalculated = round2(totalBunAmt + totalPetAmt);

  const handleSaveSignatures = () => {
    onUpdateSignatures(tellerIndex, tellerSignature, scsoSignature);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2500);
  };

  const handlePrint = () => {
    onUpdateSignatures(tellerIndex, tellerSignature, scsoSignature);
    window.print();
  };

  const handleExportCSV = () => {
    const csvRows = [
      `"SIINQEE BANK (S.C) - TELLER CASH HANDOVER TO VAULT FORM (CS-4 ANNEX II)"`,
      `"Branch:","${config.branchName} (${config.branchCode})"`,
      `"Terminal:","${teller.id} - ${teller.name} (${teller.type})"`,
      `"Vault:","${(teller.vault || 'conv').toUpperCase()}"`,
      `"Date:","${date} (${ethDate})"`,
      '',
      `"Opening Advance (From Vault)",${adv}`,
      `"Customer Cash Deposits (+)",${dep}`,
      `"Customer Cash Withdrawals (-)",${wdr}`,
      `"Expected Closing Cash",${exp}`,
      `"Handover Cash Returned (To Vault)",${tin}`,
      `"Till Variance (Over/Short)",${variance}`,
      '',
      `"DENOMINATION BREAKDOWN (CLOSING RETURN)"`,
      `"Denomination (ETB)","Bundles (1000s)","Bricks (100s)","Loose (Pcs)","1. Bundle/Reserve (ETB)","2. Loose/Petty (ETB)","Total (ETB)"`,
      ...denomRows.map(
        ({ d, bun, brk, lse, bunAmt, petAmt, rowTot }) =>
          `"ETB ${d.l}",${bun},${brk},${lse},${bunAmt},${petAmt},${rowTot}`
      ),
      `"TOTAL COUNTED HANDOVER","","","",${totalBunAmt},${totalPetAmt},${totalHandoverCalculated}`,
    ];

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `Siinqee_Handover_${teller.id}_${date}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="printable-modal-backdrop fixed inset-0 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center z-50 p-2 md:p-6 overflow-y-auto">
      <div className="printable-modal-card bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[96vh] flex flex-col overflow-hidden border border-slate-300">
        {/* Modal Toolbar - Hidden during print */}
        <div className="flex flex-wrap justify-between items-center px-6 py-3 border-b border-slate-200 bg-slate-50 no-print gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">🤝</span>
            <div>
              <h3 className="font-bold text-slate-800 text-sm">
                Cash Handover to Vault Form &amp; Digital Signatures
              </h3>
              <p className="text-[11px] text-slate-500">
                Official Form CS-4 Annex II with exact denomination verification &amp; dual sign-off
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-800 text-white font-bold text-xs shadow transition cursor-pointer"
              title="Download Handover Data as CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={handleSaveSignatures}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow transition cursor-pointer"
            >
              {isSaved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
              <span>{isSaved ? 'Signatures Saved!' : 'Save Signatures'}</span>
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-black text-amber-400 font-bold text-xs shadow transition cursor-pointer"
              title="Print or Export as PDF"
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
        <div id="cash-handover-sheet" className="printable-document p-6 md:p-8 overflow-y-auto flex-1 font-sans text-slate-900">
          {/* Header with Bank Logo and Official Voucher Badge */}
          <div className="border-b-2 border-slate-900 pb-3 mb-4">
            <div className="flex justify-between items-start gap-3">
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
                  <h1 className="text-lg md:text-xl font-black tracking-tight text-slate-950 uppercase leading-none">
                    SIINQEE BANK (S.C) / BAANKII SIINQEE
                  </h1>
                  <h2 className="text-xs font-black text-amber-800 uppercase tracking-wider mt-1">
                    Teller Cash Handover to Vault Form (Form CS-4 Annex II)
                  </h2>
                  <div className="text-[11px] text-slate-700 font-semibold mt-0.5">
                    Branch: <strong className="text-slate-950">{config.branchName}</strong> (Code: {config.branchCode}) | District: <strong>{config.district}</strong>
                  </div>
                </div>
              </div>

              {/* Official Stamp & Document Control Reference Box */}
              <div className="border border-slate-900 rounded p-2 text-right text-[11px] bg-slate-50 min-w-[210px]">
                <div className="font-bold text-slate-900">
                  Date (G.C): <span className="font-mono">{date}</span>
                </div>
                <div className="font-bold text-amber-900 text-[10px]">
                  Date (E.C): {ethDate}
                </div>
                <div className="text-[9px] text-slate-500 font-mono mt-0.5 border-t border-slate-200 pt-0.5">
                  Receipt No: HOV-{teller.id}-{date.replace(/-/g, '')}
                </div>
              </div>
            </div>
          </div>

          {/* Terminal & Custodian Metadata Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-slate-50 border border-slate-400 rounded p-2.5 mb-4 text-xs avoid-break">
            <div>
              <span className="text-[9px] font-bold text-slate-600 uppercase block">Terminal &amp; Type</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="font-black text-slate-950 text-sm font-mono">{teller.id}</span>
                <span className="px-1.5 py-0.2 rounded border border-slate-400 text-[9px] font-bold uppercase bg-white">
                  {teller.type}
                </span>
              </div>
            </div>
            <div>
              <span className="text-[9px] font-bold text-slate-600 uppercase block">Custodian / Operator</span>
              <span className="font-bold text-slate-950 text-xs block mt-0.5">{teller.name}</span>
            </div>
            <div>
              <span className="text-[9px] font-bold text-slate-600 uppercase block">Receiving Vault</span>
              <span className="font-black text-xs uppercase text-slate-900 block mt-0.5">
                {teller.vault === 'ihsan' ? 'Ihsan Islamic Vault ☪️' : 'Conventional Vault 💰'}
              </span>
            </div>
            <div>
              <span className="text-[9px] font-bold text-slate-600 uppercase block">Verification Status</span>
              <span className="font-bold text-xs text-emerald-800 block mt-0.5 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 inline" />
                {teller.syncedToVault ? 'Synced & Verified' : teller.verified ? 'Verified by Custodian' : 'Pending Sign-Off'}
              </span>
            </div>
          </div>

          {/* Financial Reconciliation Summary */}
          <div className="border border-slate-900 rounded overflow-hidden mb-4 text-xs avoid-break">
            <div className="bg-slate-900 text-white font-bold px-3 py-1.5 text-[11px] uppercase tracking-wide">
              Till Balance &amp; Physical Turn-in Statement (ETB)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-6 divide-x divide-y sm:divide-y-0 divide-slate-300 text-center">
              <div className="p-2 bg-amber-50/50">
                <div className="text-[9px] font-bold text-slate-600 uppercase">1. Opening Advance</div>
                <div className="font-mono font-bold text-slate-950 mt-0.5">{formatETB(adv)}</div>
              </div>
              <div className="p-2 bg-emerald-50/50">
                <div className="text-[9px] font-bold text-emerald-800 uppercase">2. Customer In (+)</div>
                <div className="font-mono font-bold text-emerald-900 mt-0.5">+{formatETB(dep)}</div>
              </div>
              <div className="p-2 bg-red-50/50">
                <div className="text-[9px] font-bold text-red-800 uppercase">3. Customer Out (-)</div>
                <div className="font-mono font-bold text-red-900 mt-0.5">-{formatETB(wdr)}</div>
              </div>
              <div className="p-2 bg-slate-50">
                <div className="text-[9px] font-bold text-slate-700 uppercase">Expected Closing</div>
                <div className="font-mono font-black text-slate-950 mt-0.5">{formatETB(exp)}</div>
              </div>
              <div className="p-2 bg-blue-50/60">
                <div className="text-[9px] font-bold text-blue-900 uppercase">Turn-In Handover</div>
                <div className="font-mono font-black text-blue-950 mt-0.5">{formatETB(tin)}</div>
              </div>
              <div className={`p-2 ${Math.abs(variance) > 0.01 ? 'bg-red-50' : 'bg-emerald-50'}`}>
                <div className={`text-[9px] font-bold uppercase ${Math.abs(variance) > 0.01 ? 'text-red-900' : 'text-emerald-900'}`}>
                  Till Variance
                </div>
                <div className={`font-mono font-black mt-0.5 ${Math.abs(variance) > 0.01 ? 'text-red-800' : 'text-emerald-800'}`}>
                  {variance > 0 ? `+${formatETB(variance)}` : formatETB(variance)}
                </div>
              </div>
            </div>
            {teller.notes && (
              <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-300 text-[10.5px] text-slate-700 font-medium">
                <strong>Handover Notes / Discrepancy Remarks:</strong> {teller.notes}
              </div>
            )}
          </div>

          {/* Exact Denomination Breakdown Table */}
          <div className="mb-4">
            <div className="text-xs font-bold text-slate-900 uppercase tracking-wide mb-1.5 flex justify-between items-center">
              <span>Exact Physical Denominations Counted for Vault Acceptance:</span>
              <span className="text-[11px] text-slate-600 font-mono">
                Total Physical Handover: <strong className="text-slate-950">{formatETB(totalHandoverCalculated)} ETB</strong>
              </span>
            </div>

            <div className="border border-slate-900 rounded overflow-hidden">
              <table className="w-full text-[10.5px] text-right border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white font-bold border-b border-slate-900 text-[10px] uppercase">
                    <th className="p-1.5 text-left border-r border-slate-700">Denomination (ETB)</th>
                    <th className="p-1.5 border-r border-slate-700 text-center">Bundles (1000s)</th>
                    <th className="p-1.5 border-r border-slate-700 text-center">Bricks (100s)</th>
                    <th className="p-1.5 border-r border-slate-700 text-center">Loose (Pcs)</th>
                    <th className="p-1.5 border-r border-slate-700 text-blue-300">1. Bundle / Reserve (ETB)</th>
                    <th className="p-1.5 border-r border-slate-700 text-emerald-300">2. Loose &amp; Petty (ETB)</th>
                    <th className="p-1.5 text-amber-300">Total Returned (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300 font-mono">
                  {denomRows.map(({ d, bun, brk, lse, bunAmt, petAmt, rowTot }) => (
                    <tr key={d.id} className={rowTot > 0 ? 'bg-amber-50/20' : 'bg-white'}>
                      <td className="p-1.5 text-left font-sans font-bold text-slate-950 border-r border-slate-300">
                        ETB {d.l}
                      </td>
                      <td className="p-1.5 border-r border-slate-300 text-center">{bun || '-'}</td>
                      <td className="p-1.5 border-r border-slate-300 text-center">{brk || '-'}</td>
                      <td className="p-1.5 border-r border-slate-300 text-center">{lse || '-'}</td>
                      <td className="p-1.5 border-r border-slate-300 text-blue-900 font-bold">
                        {bunAmt > 0 ? formatETB(bunAmt) : '-'}
                      </td>
                      <td className="p-1.5 border-r border-slate-300 text-emerald-900 font-bold">
                        {petAmt > 0 ? formatETB(petAmt) : '-'}
                      </td>
                      <td className="p-1.5 font-black text-slate-950">
                        {rowTot > 0 ? formatETB(rowTot) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-900 text-white font-bold font-mono border-t-2 border-slate-900">
                    <td className="p-2 text-left font-sans font-bold" colSpan={4}>
                      TOTAL COUNTED HANDOVER (ETB)
                    </td>
                    <td className="p-2 text-right text-blue-300 border-r border-slate-700">{formatETB(totalBunAmt)}</td>
                    <td className="p-2 text-right text-emerald-300 border-r border-slate-700">{formatETB(totalPetAmt)}</td>
                    <td className="p-2 text-right text-amber-300 font-black">{formatETB(totalHandoverCalculated)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* DUAL DIGITAL SIGNATURE CAPTURE & OFFICIAL CUSTODY SIGN-OFF */}
          <div className="mb-4 avoid-break">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide mb-2">
              Dual Control Custody Acceptance &amp; Signatures:
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Teller Signature Pad */}
              <SignaturePad
                label="Surrendering Teller / Operator Signature"
                signatoryTitle={teller.type === 'ATM' ? 'ATM Terminal Custodian' : 'Paying / Receiving Teller'}
                signatoryName={teller.name}
                initialSignature={tellerSignature}
                onSave={(sig) => setTellerSignature(sig)}
              />

              {/* SCSO-CASH / Vault Custodian Signature Pad */}
              <SignaturePad
                label="Receiving Vault Custodian / SCSO-CASH Signature"
                signatoryTitle="SCSO-CASH (Sr. Customer Service Officer - Cash)"
                signatoryName={config.scsoName || config.cashierName}
                initialSignature={scsoSignature}
                onSave={(sig) => setScsoSignature(sig)}
              />
            </div>
          </div>

          {/* Legal / Audit Declaration Footer */}
          <div className="p-2.5 rounded bg-slate-50 border border-slate-300 text-[9.5px] text-slate-600 leading-relaxed avoid-break">
            <strong>Dual Custody Declaration:</strong> The undersigned teller hereby confirms the physical surrender of the exact currency and denominations detailed above to the Vault Custodian. The receiving Senior Customer Service Officer (SCSO-CASH) / Chief Cashier confirms the physical verification, counting, and receipt into the branch vault under dual control regulations of Siinqee Bank (S.C).
          </div>

          <div className="text-center text-[10px] text-slate-500 mt-4 pt-2 border-t border-slate-200 avoid-break">
            Siinqee Bank (S.C) Enterprise Suite v8.2 · Handover Form CS-4 Annex II · © Ermi - All Rights Reserved
          </div>
        </div>
      </div>
    </div>
  );
};
