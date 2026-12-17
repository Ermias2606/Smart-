import React, { useState } from 'react';
import { TellerRecord, DenomCounts, DENOMINATIONS } from '../types';
import { formatETB, round2 } from '../utils/formatters';
import { X, Copy, Trash2, Check } from 'lucide-react';

interface TellerDenomModalProps {
  teller: TellerRecord;
  tellerIndex: number;
  initialTab?: 'advance' | 'turnin';
  onSave: (index: number, advanceDenoms: Record<string, DenomCounts>, turninDenoms: Record<string, DenomCounts>, advanceTot: number, turninTot: number) => void;
  onClose: () => void;
}

export const TellerDenomModal: React.FC<TellerDenomModalProps> = ({
  teller,
  tellerIndex,
  initialTab = 'advance',
  onSave,
  onClose,
}) => {
  const [tab, setTab] = useState<'advance' | 'turnin'>(initialTab);
  const [advanceDenoms, setAdvanceDenoms] = useState<Record<string, DenomCounts>>({
    ...JSON.parse(JSON.stringify(teller.advanceDenoms || {})),
  });
  const [turninDenoms, setTurninDenoms] = useState<Record<string, DenomCounts>>({
    ...JSON.parse(JSON.stringify(teller.turninDenoms || {})),
  });

  const activeMap = tab === 'advance' ? advanceDenoms : turninDenoms;
  const setActiveMap = tab === 'advance' ? setAdvanceDenoms : setTurninDenoms;

  const computeTotals = (map: Record<string, DenomCounts>) => {
    let bunTot = 0;
    let petTot = 0;
    DENOMINATIONS.forEach((d) => {
      const e = map[d.id] || { bundles: 0, bricks: 0, loose: 0 };
      const bAmt = round2(e.bundles * 1000 * d.val);
      const pAmt = round2(((e.bricks * 100) + e.loose) * d.val);
      bunTot = round2(bunTot + bAmt);
      petTot = round2(petTot + pAmt);
    });
    return { bunTot, petTot, grandTot: round2(bunTot + petTot) };
  };

  const advTotals = computeTotals(advanceDenoms);
  const retTotals = computeTotals(turninDenoms);
  const currentTotals = tab === 'advance' ? advTotals : retTotals;

  const expectedClosing = round2(advTotals.grandTot + (teller.deposits || 0) - (teller.withdrawals || 0));
  const tillVariance = round2(retTotals.grandTot - expectedClosing);

  const handleCellChange = (denomId: string, field: 'bundles' | 'bricks' | 'loose', val: string) => {
    const numVal = Math.max(0, parseInt(val) || 0);
    setActiveMap((prev) => ({
      ...prev,
      [denomId]: {
        ...(prev[denomId] || { bundles: 0, bricks: 0, loose: 0 }),
        [field]: numVal,
      },
    }));
  };

  const handleCopyAdvanceToReturn = () => {
    setTurninDenoms(JSON.parse(JSON.stringify(advanceDenoms)));
    setTab('turnin');
  };

  const handleClearCurrentTab = () => {
    const blank: Record<string, DenomCounts> = {};
    DENOMINATIONS.forEach((d) => {
      blank[d.id] = { bundles: 0, bricks: 0, loose: 0 };
    });
    setActiveMap(blank);
  };

  const handleSave = () => {
    onSave(tellerIndex, advanceDenoms, turninDenoms, advTotals.grandTot, retTotals.grandTot);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center z-50 p-3 md:p-6 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[92vh] flex flex-col border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center px-6 py-3.5 border-b border-slate-200 bg-slate-50">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">
              Exact Denomination Breakdown: <span className="text-amber-700">{teller.id} ({teller.name})</span>
            </h3>
            <p className="text-[11px] text-slate-500">
              Vault: <strong>{(teller.vault || 'conv').toUpperCase()}</strong> | Type: <strong>{teller.type}</strong>
            </p>
          </div>
          <button onClick={onClose} className="p-1 rounded text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Bar & Action Controls */}
        <div className="px-6 pt-3 pb-2 border-b border-slate-200 flex flex-wrap justify-between items-center gap-2 bg-white">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('advance')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                tab === 'advance'
                  ? 'bg-amber-500 text-slate-900 shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              📤 Opening Advance (From Vault) [{formatETB(advTotals.grandTot)} ETB]
            </button>
            <button
              type="button"
              onClick={() => setTab('turnin')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                tab === 'turnin'
                  ? 'bg-amber-500 text-slate-900 shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              📥 End Closing Return (To Vault) [{formatETB(retTotals.grandTot)} ETB]
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyAdvanceToReturn}
              className="flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg"
              title="Copy Opening Denominations to Closing Return"
            >
              <Copy className="w-3 h-3" />
              <span>Copy Advance → Return</span>
            </button>
            <button
              type="button"
              onClick={handleClearCurrentTab}
              className="flex items-center gap-1 text-[11px] font-bold text-red-600 hover:bg-red-50 px-2 py-1 rounded-lg"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear Tab</span>
            </button>
          </div>
        </div>

        {/* Live Reconciliation Banner */}
        <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200">
          {tab === 'advance' ? (
            <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-2">
                <span className="text-[10px] font-bold text-blue-700 uppercase">1. Bundle / Reserve Cash</span>
                <div className="font-mono font-bold text-blue-900 text-sm mt-0.5">{formatETB(advTotals.bunTot)} ETB</div>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2">
                <span className="text-[10px] font-bold text-emerald-700 uppercase">2. Loose &amp; Petty Cash</span>
                <div className="font-mono font-bold text-emerald-900 text-sm mt-0.5">{formatETB(advTotals.petTot)} ETB</div>
              </div>
              <div className="bg-amber-100 border border-amber-300 rounded-lg p-2">
                <span className="text-[10px] font-bold text-amber-900 uppercase">Total Advance Disbursed</span>
                <div className="font-mono font-black text-slate-900 text-sm mt-0.5">{formatETB(advTotals.grandTot)} ETB</div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
              <div className="bg-slate-100 border border-slate-300 rounded-lg p-2">
                <span className="text-[10px] font-bold text-slate-600 uppercase">Expected Closing Cash</span>
                <div className="font-mono font-bold text-slate-900 text-sm mt-0.5">{formatETB(expectedClosing)} ETB</div>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-2">
                <span className="text-[10px] font-bold text-blue-700 uppercase">Counted Closing Return</span>
                <div className="font-mono font-bold text-blue-900 text-sm mt-0.5">{formatETB(retTotals.grandTot)} ETB</div>
              </div>
              <div className={`border rounded-lg p-2 ${Math.abs(tillVariance) > 0.01 ? 'bg-red-50 border-red-300' : 'bg-emerald-50 border-emerald-300'}`}>
                <span className={`text-[10px] font-bold uppercase ${Math.abs(tillVariance) > 0.01 ? 'text-red-700' : 'text-emerald-700'}`}>
                  Till Variance (Discrepancy)
                </span>
                <div className={`font-mono font-black text-sm mt-0.5 ${Math.abs(tillVariance) > 0.01 ? 'text-red-700' : 'text-emerald-700'}`}>
                  {tillVariance > 0 ? `+${formatETB(tillVariance)} (OVER)` : tillVariance < 0 ? `${formatETB(tillVariance)} (SHORT)` : '0.00 ✓ BALANCED'}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 12-Denomination Grid */}
        <div className="p-6 overflow-y-auto flex-1">
          <div className="border border-slate-300 rounded-lg overflow-hidden">
            <table className="w-full text-xs text-right border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white font-bold text-[11px]">
                  <th className="p-2 text-left border-r border-slate-700">Denom (ETB)</th>
                  <th className="p-2 border-r border-slate-700 text-center">Bundles (1,000)</th>
                  <th className="p-2 border-r border-slate-700 text-center">Bricks (100)</th>
                  <th className="p-2 border-r border-slate-700 text-center">Loose (Pcs)</th>
                  <th className="p-2 border-r border-slate-700 text-blue-300">1. Bundle / Reserve</th>
                  <th className="p-2 border-r border-slate-700 text-emerald-300">2. Loose &amp; Petty</th>
                  <th className="p-2 text-amber-300">Row Total (ETB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono">
                {DENOMINATIONS.map((d) => {
                  const entry = activeMap[d.id] || { bundles: 0, bricks: 0, loose: 0 };
                  const bun = entry.bundles || 0;
                  const brk = entry.bricks || 0;
                  const lse = entry.loose || 0;
                  const bunAmt = round2(bun * 1000 * d.val);
                  const petAmt = round2(((brk * 100) + lse) * d.val);
                  const rowTot = round2(bunAmt + petAmt);

                  return (
                    <tr key={d.id} className={rowTot > 0 ? 'bg-amber-50/20' : 'bg-white'}>
                      <td className="p-2 text-left font-sans font-bold text-slate-800 border-r border-slate-200">
                        ETB {d.l}
                      </td>
                      <td className="p-1 border-r border-slate-200 text-center">
                        <input
                          type="number"
                          min="0"
                          value={bun || ''}
                          onChange={(e) => handleCellChange(d.id, 'bundles', e.target.value)}
                          placeholder="0"
                          className="w-16 px-1.5 py-1 border border-slate-300 rounded text-right font-bold focus:border-amber-500"
                        />
                      </td>
                      <td className="p-1 border-r border-slate-200 text-center">
                        <input
                          type="number"
                          min="0"
                          value={brk || ''}
                          onChange={(e) => handleCellChange(d.id, 'bricks', e.target.value)}
                          placeholder="0"
                          className="w-16 px-1.5 py-1 border border-slate-300 rounded text-right font-bold focus:border-amber-500"
                        />
                      </td>
                      <td className="p-1 border-r border-slate-200 text-center">
                        <input
                          type="number"
                          min="0"
                          value={lse || ''}
                          onChange={(e) => handleCellChange(d.id, 'loose', e.target.value)}
                          placeholder="0"
                          className="w-16 px-1.5 py-1 border border-slate-300 rounded text-right font-bold focus:border-amber-500"
                        />
                      </td>
                      <td className="p-2 border-r border-slate-200 text-blue-800 font-bold">
                        {bunAmt > 0 ? formatETB(bunAmt) : '-'}
                      </td>
                      <td className="p-2 border-r border-slate-200 text-emerald-800 font-bold">
                        {petAmt > 0 ? formatETB(petAmt) : '-'}
                      </td>
                      <td className="p-2 font-black text-slate-900">
                        {rowTot > 0 ? formatETB(rowTot) : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-900 text-white font-bold font-mono">
                  <td className="p-2.5 text-left font-sans font-bold" colSpan={4}>
                    TOTAL ({tab === 'advance' ? 'OPENING ADVANCE' : 'CLOSING RETURN'}):
                  </td>
                  <td className="p-2.5 text-blue-300">{formatETB(currentTotals.bunTot)}</td>
                  <td className="p-2.5 text-emerald-300">{formatETB(currentTotals.petTot)}</td>
                  <td className="p-2.5 text-amber-400 font-black">{formatETB(currentTotals.grandTot)} ETB</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-between items-center text-xs">
          <span className="text-slate-500 text-[11px]">
            Bundles route directly to <strong>1. Bundle / Reserve</strong>; Bricks &amp; Loose to <strong>2. Loose &amp; Petty</strong> upon sync.
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-bold hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Save Exact Denominations</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
