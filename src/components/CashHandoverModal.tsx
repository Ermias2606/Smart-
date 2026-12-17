import React, { useState } from 'react';
import { TellerRecord, BranchConfig, DENOMINATIONS } from '../types';
import { formatETB, round2 } from '../utils/formatters';
import { gregorianToEthiopian } from '../utils/ethiopianDate';
import { SignaturePad } from './SignaturePad';
import { Printer, X, Check, Save } from 'lucide-react';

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
    // Ensure signatures are saved to state before printing
    onUpdateSignatures(tellerIndex, tellerSignature, scsoSignature);
    window.print();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center z-50 p-2 md:p-6 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[96vh] flex flex-col overflow-hidden border border-slate-200 print:shadow-none print:max-h-none print:w-full print:border-none print:m-0">
        {/* Modal Toolbar - Hidden during print */}
        <div className="flex justify-between items-center px-6 py-3 border-b border-slate-200 bg-slate-50 no-print">
          <div className="flex items-center gap-2">
            <span className="text-xl">🤝</span>
            <div>
              <h3 className="font-bold text-slate-800 text-sm">
                Cash Handover to Vault Form &amp; Digital Signature Capture
              </h3>
              <p className="text-[11px] text-slate-500">
                Official closing turn-in form with exact denomination verification &amp; dual sign-off
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleSaveSignatures}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow transition cursor-pointer"
            >
              {isSaved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
              <span>{isSaved ? 'Saved!' : 'Save Signatures'}</span>
            </button>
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

        {/* Printable Handover Document Body */}
        <div className="p-6 md:p-8 overflow-y-auto flex-1 font-sans text-slate-800 print:p-0 print:overflow-visible" id="cash-handover-sheet">
          {/* Header with Bank Logo */}
          <div className="flex justify-between items-start border-b-2 border-slate-900 pb-3 mb-4">
            <div className="flex items-center gap-3.5">
              {config.logoUrl ? (
                <img
                  src={config.logoUrl}
                  alt="Bank Logo"
                  className="max-h-16 max-w-[130px] object-contain"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-slate-900 flex items-center justify-center text-amber-500 font-black text-xl shadow">
                  S
                </div>
              )}
              <div>
                <h1 className="text-lg font-black tracking-tight text-slate-900 uppercase">
                  Siinqee Bank (S.C)
                </h1>
                <h2 className="text-xs font-bold text-amber-700 uppercase tracking-wider">
                  Teller Cash Handover to Vault Form (Form CS-4 Annex II)
                </h2>
                <div className="text-[11px] text-slate-600 font-medium">
                  Branch: <strong className="text-slate-900">{config.branchName}</strong> ({config.branchCode}) | District: <strong>{config.district}</strong>
                </div>
              </div>
            </div>

            <div className="text-right text-xs">
              <div className="font-bold text-slate-800">
                Date: <span className="font-mono">{date}</span>
              </div>
              <div className="font-semibold text-amber-700 text-[11px]">
                {ethDate}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">
                Receipt No: HOV-{teller.id}-{date.replace(/-/g, '')}
              </div>
            </div>
          </div>

          {/* Terminal & Custodian Metadata Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-300 rounded-lg p-3 mb-4 text-xs">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase block">Terminal ID</span>
              <span className="font-black text-slate-900 text-sm font-mono">{teller.id}</span>
              <span className={`ml-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold ${
                teller.type === 'ATM' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {teller.type}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase block">Custodian / Operator</span>
              <span className="font-bold text-slate-900 text-xs">{teller.name}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase block">Receiving Vault</span>
              <span className="font-black text-xs uppercase text-slate-800">
                {teller.vault === 'ihsan' ? 'Ihsan Islamic Vault ☪️' : 'Conventional Vault 💰'}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase block">Verification Status</span>
              <span className={`font-bold text-xs ${teller.syncedToVault ? 'text-emerald-700' : 'text-amber-700'}`}>
                {teller.syncedToVault ? '✓ Synced to Vault Sheet' : teller.verified ? '✓ Verified by Custodian' : '⏳ Pending Sign-Off'}
              </span>
            </div>
          </div>

          {/* Financial Reconciliation Summary */}
          <div className="border border-slate-300 rounded-lg overflow-hidden mb-4 text-xs">
            <div className="bg-slate-900 text-white font-bold px-3 py-1.5 text-xs">
              Till Balance &amp; Reconciliation Statement (ETB)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-6 divide-x divide-y sm:divide-y-0 divide-slate-200 text-center">
              <div className="p-2.5 bg-amber-50/50">
                <div className="text-[10px] font-bold text-slate-500 uppercase">1. Opening Advance</div>
                <div className="font-mono font-bold text-slate-900 mt-1">{formatETB(adv)}</div>
              </div>
              <div className="p-2.5 bg-emerald-50/50">
                <div className="text-[10px] font-bold text-emerald-700 uppercase">2. Customer In (+)</div>
                <div className="font-mono font-bold text-emerald-800 mt-1">+{formatETB(dep)}</div>
              </div>
              <div className="p-2.5 bg-red-50/50">
                <div className="text-[10px] font-bold text-red-700 uppercase">3. Customer Out (-)</div>
                <div className="font-mono font-bold text-red-800 mt-1">-{formatETB(wdr)}</div>
              </div>
              <div className="p-2.5 bg-slate-50">
                <div className="text-[10px] font-bold text-slate-600 uppercase">Expected Balance</div>
                <div className="font-mono font-black text-slate-900 mt-1">{formatETB(exp)}</div>
              </div>
              <div className="p-2.5 bg-blue-50/60">
                <div className="text-[10px] font-bold text-blue-800 uppercase">Handover Cash Returned</div>
                <div className="font-mono font-black text-blue-800 mt-1">{formatETB(tin)}</div>
              </div>
              <div className={`p-2.5 ${Math.abs(variance) > 0.01 ? 'bg-red-50' : 'bg-emerald-50'}`}>
                <div className={`text-[10px] font-bold uppercase ${Math.abs(variance) > 0.01 ? 'text-red-700' : 'text-emerald-700'}`}>
                  Till Variance
                </div>
                <div className={`font-mono font-black mt-1 ${Math.abs(variance) > 0.01 ? 'text-red-700' : 'text-emerald-700'}`}>
                  {variance > 0 ? `+${formatETB(variance)}` : formatETB(variance)}
                </div>
              </div>
            </div>
            {teller.notes && (
              <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-600 font-medium">
                <strong>Handover Notes / Discrepancy Reason:</strong> {teller.notes}
              </div>
            )}
          </div>

          {/* Exact Denomination Breakdown Table */}
          <div className="mb-5">
            <div className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5 flex justify-between items-center">
              <span>Exact Physical Denomination Returned to Vault:</span>
              <span className="text-[11px] text-slate-500 font-mono">
                Total Denomination Count: <strong>{formatETB(totalHandoverCalculated)} ETB</strong>
              </span>
            </div>

            <div className="border border-slate-300 rounded-lg overflow-hidden">
              <table className="w-full text-[10px] text-right border-collapse">
                <thead>
                  <tr className="bg-slate-800 text-white font-bold">
                    <th className="p-1.5 text-left font-bold border-r border-slate-700">Denomination (ETB)</th>
                    <th className="p-1.5 font-bold border-r border-slate-700">Bundles (1,000s)</th>
                    <th className="p-1.5 font-bold border-r border-slate-700">Bricks (100s)</th>
                    <th className="p-1.5 font-bold border-r border-slate-700">Loose (Pcs)</th>
                    <th className="p-1.5 font-bold border-r border-slate-700 text-blue-300">1. Bundle / Reserve (ETB)</th>
                    <th className="p-1.5 font-bold border-r border-slate-700 text-emerald-300">2. Loose &amp; Petty (ETB)</th>
                    <th className="p-1.5 font-bold text-amber-300">Total Returned (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono">
                  {denomRows.map(({ d, bun, brk, lse, bunAmt, petAmt, rowTot }) => (
                    <tr key={d.id} className={rowTot > 0 ? 'bg-amber-50/20' : 'bg-white'}>
                      <td className="p-1.5 text-left font-sans font-bold text-slate-900 border-r border-slate-200">
                        ETB {d.l}
                      </td>
                      <td className="p-1.5 border-r border-slate-200">{bun || '-'}</td>
                      <td className="p-1.5 border-r border-slate-200">{brk || '-'}</td>
                      <td className="p-1.5 border-r border-slate-200">{lse || '-'}</td>
                      <td className="p-1.5 border-r border-slate-200 text-blue-800 font-semibold">
                        {bunAmt > 0 ? formatETB(bunAmt) : '-'}
                      </td>
                      <td className="p-1.5 border-r border-slate-200 text-emerald-800 font-semibold">
                        {petAmt > 0 ? formatETB(petAmt) : '-'}
                      </td>
                      <td className="p-1.5 font-bold text-slate-900">
                        {rowTot > 0 ? formatETB(rowTot) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-900 text-white font-bold font-mono">
                    <td className="p-2 text-left font-sans font-bold" colSpan={4}>
                      TOTAL COUNTED HANDOVER (ETB)
                    </td>
                    <td className="p-2 text-right text-blue-300">{formatETB(totalBunAmt)}</td>
                    <td className="p-2 text-right text-emerald-300">{formatETB(totalPetAmt)}</td>
                    <td className="p-2 text-right text-amber-400 font-bold">{formatETB(totalHandoverCalculated)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* DUAL DIGITAL SIGNATURE CAPTURE PADS */}
          <div className="mb-4">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              Dual Custody Handover Authentication &amp; Digital Signatures:
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Teller / Operator Signature */}
              <SignaturePad
                label="Surrendering Teller / Operator Signature"
                signatoryTitle={teller.type === 'ATM' ? 'ATM Terminal Custodian' : 'Paying / Receiving Teller'}
                signatoryName={teller.name}
                initialSignature={tellerSignature}
                onSave={(sig) => setTellerSignature(sig)}
              />

              {/* SCSO-CASH / Vault Custodian Signature */}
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
          <div className="p-2.5 rounded bg-slate-50 border border-slate-200 text-[10px] text-slate-500 leading-relaxed">
            <strong>Custody &amp; Handover Declaration:</strong> The undersigned teller hereby confirms the physical surrender of the exact cash currency and denominations detailed above to the Vault Custodian. The receiving Senior Customer Service Officer (SCSO-CASH) / Chief Cashier confirms the physical count and acceptance into the branch safe/vault under dual control regulations.
          </div>

          <div className="text-center text-[10px] text-slate-400 mt-4 pt-2 border-t border-slate-100">
            Siinqee Bank (S.C) Enterprise Suite v8.2 · Handover Form CS-4 Annex II · © Ermi - All Rights Reserved
          </div>
        </div>
      </div>
    </div>
  );
};
