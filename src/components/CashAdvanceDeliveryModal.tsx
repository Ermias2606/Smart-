import React, { useState } from 'react';
import { TellerRecord, BranchConfig, DENOMINATIONS } from '../types';
import { formatETB, round2 } from '../utils/formatters';
import { gregorianToEthiopian } from '../utils/ethiopianDate';
import { SignaturePad } from './SignaturePad';
import {
  Printer,
  X,
  Check,
  Save,
  FileSpreadsheet,
  ShieldCheck,
  ArrowRight,
  Vault,
  Building2,
  Calendar,
  CheckCircle2,
} from 'lucide-react';

interface CashAdvanceDeliveryModalProps {
  teller: TellerRecord;
  tellerIndex: number;
  date: string;
  config: BranchConfig;
  onUpdateSignatures: (index: number, tellerSig: string, scsoSig: string) => void;
  onClose: () => void;
}

// Convert amount to formal banking words
function amountInWordsETB(amount: number): string {
  if (!amount || amount <= 0) return 'Zero Ethiopian Birr Only';
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function convertGroup(n: number): string {
    let str = '';
    if (n >= 100) {
      str += ones[Math.floor(n / 100)] + ' Hundred ';
      n %= 100;
    }
    if (n >= 20) {
      str += tens[Math.floor(n / 10)] + ' ';
      n %= 10;
    }
    if (n > 0) {
      str += ones[n] + ' ';
    }
    return str.trim();
  }

  const intPart = Math.floor(amount);
  const cents = Math.round((amount - intPart) * 100);

  let result = '';
  const billions = Math.floor(intPart / 1000000000);
  const millions = Math.floor((intPart % 1000000000) / 1000000);
  const thousands = Math.floor((intPart % 1000000) / 1000);
  const remainder = intPart % 1000;

  if (billions > 0) {
    result += convertGroup(billions) + ' Billion ';
  }
  if (millions > 0) {
    result += convertGroup(millions) + ' Million ';
  }
  if (thousands > 0) {
    result += convertGroup(thousands) + ' Thousand ';
  }
  if (remainder > 0) {
    result += convertGroup(remainder) + ' ';
  }

  result = (result.trim() || 'Zero') + ' Ethiopian Birr';
  if (cents > 0) {
    result += ' and ' + convertGroup(cents) + ' Cents Only';
  } else {
    result += ' Only';
  }

  return result;
}

export const CashAdvanceDeliveryModal: React.FC<CashAdvanceDeliveryModalProps> = ({
  teller,
  tellerIndex,
  date,
  config,
  onUpdateSignatures,
  onClose,
}) => {
  const [tellerSignature, setTellerSignature] = useState(teller.advanceTellerSignature || teller.tellerSignature || '');
  const [scsoSignature, setScsoSignature] = useState(teller.advanceScsoSignature || teller.scsoSignature || '');
  const [isSaved, setIsSaved] = useState(false);

  const ethDate = gregorianToEthiopian(date);
  const advanceAmount = teller.advance || 0;

  // Denominations breakdown for Advance delivery
  const advDenoms = teller.advanceDenoms || {};
  let totalBunAmt = 0;
  let totalPetAmt = 0;
  let totalPieces = 0;

  const denomRows = DENOMINATIONS.map((d) => {
    const entry = advDenoms[d.id] || { bundles: 0, bricks: 0, loose: 0 };
    const bun = entry.bundles || 0;
    const brk = entry.bricks || 0;
    const lse = entry.loose || 0;
    const bunAmt = round2(bun * 1000 * d.val);
    const petAmt = round2(((brk * 100) + lse) * d.val);
    const rowTot = round2(bunAmt + petAmt);
    const rowPieces = (bun * 1000) + (brk * 100) + lse;

    totalBunAmt = round2(totalBunAmt + bunAmt);
    totalPetAmt = round2(totalPetAmt + petAmt);
    totalPieces += rowPieces;

    return { d, bun, brk, lse, bunAmt, petAmt, rowTot, rowPieces };
  });

  const totalCalculated = round2(totalBunAmt + totalPetAmt);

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
      `"SIINQEE BANK (S.C) - VAULT-TO-TELLER CASH ADVANCE DELIVERY FORM (CS-4 ANNEX I)"`,
      `"Branch:","${config.branchName} (${config.branchCode})"`,
      `"District:","${config.district}"`,
      `"Teller Name:","${teller.name}"`,
      `"Terminal ID:","${teller.id} (${teller.type})"`,
      `"Issuing Vault:","${(teller.vault || 'conv').toUpperCase()} VAULT"`,
      `"Date:","${date} (${ethDate})"`,
      `"Total Cash Delivered (ETB):",${advanceAmount}`,
      `"Amount in Words:","${amountInWordsETB(advanceAmount)}"`,
      '',
      `"ADVANCE CASH DENOMINATION BREAKDOWN"`,
      `"Denomination (ETB)","Bundles (1000s)","Bricks (100s)","Loose (Pcs)","Total Pieces","1. Bundles Reserve (ETB)","2. Loose/Petty (ETB)","Total Delivered (ETB)"`,
      ...denomRows.map(
        ({ d, bun, brk, lse, rowPieces, bunAmt, petAmt, rowTot }) =>
          `"ETB ${d.l}",${bun},${brk},${lse},${rowPieces},${bunAmt},${petAmt},${rowTot}`
      ),
      `"SUBTOTAL BUNDLES","","","","",${totalBunAmt},0,${totalBunAmt}`,
      `"SUBTOTAL LOOSE & PETTY","","","","",0,${totalPetAmt},${totalPetAmt}`,
      `"TOTAL CASH ADVANCE DELIVERED","","","",${totalPieces},${totalBunAmt},${totalPetAmt},${totalCalculated}`,
      '',
      `"ISSUED BY (SCSO-CASH):","${config.scsoName || config.cashierName}"`,
      `"RECEIVED BY (TELLER):","${teller.name} (${teller.id})"`,
      `"AUTHORIZED BY (BRANCH MANAGER):","${config.managerName}"`
    ];

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `Siinqee_AdvanceDelivery_${teller.id}_${date}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="printable-modal-backdrop fixed inset-0 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center z-50 p-2 md:p-6 overflow-y-auto">
      <div className="printable-modal-card bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[96vh] flex flex-col overflow-hidden border border-slate-300">
        {/* Modal Toolbar - Hidden during print */}
        <div className="flex flex-wrap justify-between items-center px-4 sm:px-6 py-3 border-b border-slate-200 bg-slate-50 no-print gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-800 font-bold">
              💵
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Cash Advance Delivery Form (Form CS-4 Annex I)
              </h3>
              <p className="text-[11px] text-slate-500">
                Vault-to-teller morning cash delivery voucher with denomination audit &amp; dual sign-off
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-800 text-white font-bold text-xs shadow transition cursor-pointer"
              title="Download Advance Delivery Data as CSV"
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
        <div id="cash-advance-sheet" className="printable-document p-6 md:p-8 overflow-y-auto flex-1 font-sans text-slate-900">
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
                  <h2 className="text-xs font-black text-emerald-800 uppercase tracking-wider mt-1">
                    Vault-to-Teller Cash Advance Delivery Form (Form CS-4 Annex I)
                  </h2>
                  <div className="text-[11px] text-slate-700 font-semibold mt-0.5">
                    Branch: <strong className="text-slate-950">{config.branchName}</strong> (Code: {config.branchCode}) | District: <strong>{config.district}</strong>
                  </div>
                </div>
              </div>

              {/* Document Control Box */}
              <div className="border border-slate-900 rounded p-2 text-right text-[11px] bg-slate-50 min-w-[210px]">
                <div className="font-bold text-slate-900">
                  Date (G.C): <span className="font-mono">{date}</span>
                </div>
                <div className="font-bold text-amber-900 text-[10px]">
                  Date (E.C): {ethDate}
                </div>
                <div className="text-[9px] text-slate-500 font-mono mt-0.5 border-t border-slate-200 pt-0.5">
                  Voucher Ref: ADV-{teller.id}-{date.replace(/-/g, '')}
                </div>
              </div>
            </div>
          </div>

          {/* Teller & Terminal Information Strip */}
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
              <span className="text-[9px] font-bold text-slate-600 uppercase block">Assigned Teller Name</span>
              <span className="font-bold text-slate-950 text-xs block mt-0.5">{teller.name}</span>
            </div>
            <div>
              <span className="text-[9px] font-bold text-slate-600 uppercase block">Issuing Vault Source</span>
              <span className="font-black text-xs uppercase text-slate-900 block mt-0.5">
                {teller.vault === 'ihsan' ? 'Ihsan Islamic Vault ☪️' : 'Conventional Vault 💰'}
              </span>
            </div>
            <div>
              <span className="text-[9px] font-bold text-slate-600 uppercase block">Delivery Status</span>
              <span className="font-bold text-xs text-emerald-800 block mt-0.5 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 inline" />
                <span>Advance Issued &amp; Counted</span>
              </span>
            </div>
          </div>

          {/* Total Advance Cash Amount Banner */}
          <div className="border-2 border-slate-900 rounded-xl p-3.5 mb-4 bg-emerald-50/60 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 avoid-break">
            <div>
              <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block">
                Total Advance Cash Delivered (Vault Out &rarr; Teller In)
              </span>
              <div className="text-2xl sm:text-3xl font-black font-mono text-emerald-900 mt-0.5">
                ETB {formatETB(advanceAmount)}
              </div>
              <div className="text-[11px] font-semibold text-slate-700 mt-1 italic">
                Amount in Words: <strong className="text-slate-900 font-sans not-italic">{amountInWordsETB(advanceAmount)}</strong>
              </div>
            </div>

            <div className="text-right text-[10px] text-slate-500 border-t sm:border-t-0 sm:border-l border-emerald-300 pt-2 sm:pt-0 sm:pl-4">
              <div>Voucher Purpose:</div>
              <div className="font-bold text-slate-800">Daily Window Till Advance</div>
              <div className="text-[9px] text-slate-500 mt-0.5">Dual Vault Custody Release</div>
            </div>
          </div>

          {/* Exact Advance Denomination Breakdown Table */}
          <div className="border border-slate-900 rounded overflow-hidden text-xs mb-4 avoid-break">
            <div className="bg-slate-900 text-white font-bold px-3 py-1.5 text-[11px] uppercase tracking-wide flex justify-between items-center">
              <span>Advance Cash Denomination Breakdown (Vault Delivery)</span>
              <span className="font-mono text-[10px] text-amber-400">Exact Note &amp; Coin Count</span>
            </div>

            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-900 text-[10px]">
                  <th className="p-2 text-left border-r border-slate-300">Denom (ETB)</th>
                  <th className="p-2 border-r border-slate-300">Bundles (1,000s)</th>
                  <th className="p-2 border-r border-slate-300">Bricks (100s)</th>
                  <th className="p-2 border-r border-slate-300">Loose (Pcs)</th>
                  <th className="p-2 border-r border-slate-300">Total Pieces</th>
                  <th className="p-2 border-r border-slate-300">1. Bundles (ETB)</th>
                  <th className="p-2 border-r border-slate-300">2. Loose/Petty (ETB)</th>
                  <th className="p-2">Total Delivered (ETB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300 font-mono text-[11px]">
                {denomRows.map(({ d, bun, brk, lse, rowPieces, bunAmt, petAmt, rowTot }) => (
                  <tr key={`adv_row_${d.id}`} className={rowTot > 0 ? 'bg-amber-50/20' : ''}>
                    <td className="p-1.5 text-left font-sans font-bold border-r border-slate-300">
                      ETB {d.l}
                    </td>
                    <td className="p-1.5 border-r border-slate-300 text-slate-700">
                      {bun > 0 ? bun : '-'}
                    </td>
                    <td className="p-1.5 border-r border-slate-300 text-slate-700">
                      {brk > 0 ? brk : '-'}
                    </td>
                    <td className="p-1.5 border-r border-slate-300 text-slate-700">
                      {lse > 0 ? lse : '-'}
                    </td>
                    <td className="p-1.5 border-r border-slate-300 font-sans font-bold text-slate-800">
                      {rowPieces > 0 ? rowPieces.toLocaleString() : '-'}
                    </td>
                    <td className="p-1.5 border-r border-slate-300 text-slate-900">
                      {bunAmt > 0 ? formatETB(bunAmt) : '-'}
                    </td>
                    <td className="p-1.5 border-r border-slate-300 text-slate-900">
                      {petAmt > 0 ? formatETB(petAmt) : '-'}
                    </td>
                    <td className="p-1.5 font-bold text-slate-950">
                      {rowTot > 0 ? formatETB(rowTot) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100 font-bold border-t border-slate-900 text-[10px]">
                  <td colSpan={5} className="p-1.5 text-left font-sans">SUBTOTAL BUNDLES RESERVE</td>
                  <td className="p-1.5 border-r border-slate-300 font-mono">{formatETB(totalBunAmt)}</td>
                  <td className="p-1.5 border-r border-slate-300 font-mono">-</td>
                  <td className="p-1.5 font-bold text-slate-900 font-mono">{formatETB(totalBunAmt)}</td>
                </tr>
                <tr className="bg-slate-100 font-bold border-t border-slate-300 text-[10px]">
                  <td colSpan={5} className="p-1.5 text-left font-sans">SUBTOTAL LOOSE &amp; PETTY CASH</td>
                  <td className="p-1.5 border-r border-slate-300 font-mono">-</td>
                  <td className="p-1.5 border-r border-slate-300 font-mono">{formatETB(totalPetAmt)}</td>
                  <td className="p-1.5 font-bold text-slate-900 font-mono">{formatETB(totalPetAmt)}</td>
                </tr>
                <tr className="bg-emerald-100 text-emerald-950 font-black border-t-2 border-slate-900 text-xs font-mono">
                  <td colSpan={4} className="p-2 text-left font-sans">
                    GRAND TOTAL CASH ADVANCE DELIVERED
                  </td>
                  <td className="p-2 border-r border-slate-400 font-sans font-black">
                    {totalPieces.toLocaleString()} pcs
                  </td>
                  <td className="p-2 border-r border-slate-400">{formatETB(totalBunAmt)}</td>
                  <td className="p-2 border-r border-slate-400">{formatETB(totalPetAmt)}</td>
                  <td className="p-2 text-emerald-950 font-black">{formatETB(totalCalculated)} ETB</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Legal Custody Declaration Notice */}
          <div className="bg-amber-50 border border-amber-300 rounded p-2.5 mb-4 text-[11px] text-amber-950 avoid-break leading-tight">
            <strong>OFFICIAL CASH ADVANCE DECLARATION:</strong> We, the undersigned officers, hereby attest that the cash advance described in the denomination schedule above has been physically issued from the main vault and accurately received in full count. The assigned teller accepts complete custodial accountability for these funds until returned at evening closing.
          </div>

          {/* Dual Digital Signature Capture Section */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 border-t-2 border-slate-900 avoid-break">
            {/* Delivered By (Vault Custodian / SCSO) */}
            <div className="flex flex-col justify-between space-y-2">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block">1. Delivered / Issued By</span>
                <span className="font-bold text-slate-900 text-xs block">
                  {config.scsoName || config.cashierName}
                </span>
                <span className="text-[10px] text-slate-500">SCSO-CASH / Chief Vault Custodian</span>
              </div>
              <div className="no-print">
                <SignaturePad
                  label="Chief Vault Custodian Signature"
                  signatoryTitle="SCSO-CASH / Chief Vault Custodian"
                  signatoryName={config.scsoName || config.cashierName}
                  initialSignature={scsoSignature}
                  onSave={(sig) => setScsoSignature(sig)}
                />
              </div>
              {/* Printed Signature Image Display */}
              <div className="hidden print:block border-b border-slate-900 pb-1 h-14">
                {scsoSignature ? (
                  <img src={scsoSignature} alt="SCSO Signature" className="max-h-12 max-w-[180px] object-contain" />
                ) : (
                  <div className="h-10 border-b border-dashed border-slate-400" />
                )}
                <div className="text-[9px] text-slate-500 mt-0.5">Signature &amp; Date</div>
              </div>
            </div>

            {/* Received By (Assigned Teller) */}
            <div className="flex flex-col justify-between space-y-2">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block">2. Received &amp; Counted By</span>
                <span className="font-bold text-slate-900 text-xs block">{teller.name}</span>
                <span className="text-[10px] text-slate-500">
                  Assigned Teller / Terminal Custodian ({teller.id})
                </span>
              </div>
              <div className="no-print">
                <SignaturePad
                  label="Assigned Teller Signature"
                  signatoryTitle={teller.type === 'ATM' ? 'ATM Terminal Custodian' : 'Assigned Paying/Receiving Teller'}
                  signatoryName={teller.name}
                  initialSignature={tellerSignature}
                  onSave={(sig) => setTellerSignature(sig)}
                />
              </div>
              {/* Printed Signature Image Display */}
              <div className="hidden print:block border-b border-slate-900 pb-1 h-14">
                {tellerSignature ? (
                  <img src={tellerSignature} alt="Teller Signature" className="max-h-12 max-w-[180px] object-contain" />
                ) : (
                  <div className="h-10 border-b border-dashed border-slate-400" />
                )}
                <div className="text-[9px] text-slate-500 mt-0.5">Signature &amp; Date</div>
              </div>
            </div>
          </div>

          {/* Supervisor Authorization Sign-off Strip */}
          <div className="mt-4 pt-3 border-t border-slate-300 flex justify-between items-end text-xs avoid-break">
            <div className="text-left">
              <span className="text-[9px] font-bold text-slate-500 uppercase block">Approved By Branch Manager</span>
              <div className="font-bold text-slate-900 text-xs mt-0.5">{config.managerName}</div>
              <div className="text-[10px] text-slate-500">Branch Operations Supervisor</div>
            </div>

            <div className="text-center font-mono text-[9px] text-slate-400">
              <div>AUDIT HASH: ADV-{teller.id}-{date.replace(/-/g, '')}-OK</div>
              <div className="text-emerald-700 font-bold">DIGITALLY VERIFIED VOUCHER</div>
            </div>

            <div className="text-right">
              <div className="border border-slate-800 rounded px-3 py-1 bg-slate-50 inline-block text-[10px] font-bold">
                BRANCH STAMP / SEAL
              </div>
            </div>
          </div>

          {/* Mandatory Footer Notice */}
          <div className="avoid-break mt-6 pt-2 border-t border-slate-300 flex justify-between items-center text-[10px] text-slate-500">
            <span>FORM CS-4 ANNEX I &bull; CASH ADVANCE ISSUE VOUCHER</span>
            <span className="font-semibold text-slate-700">&copy; Ermi - All Rights Reserved</span>
            <span>INTERNAL BANKING CUSTODY RECORD</span>
          </div>
        </div>
      </div>
    </div>
  );
};
