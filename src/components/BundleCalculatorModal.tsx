import React, { useState } from 'react';
import { DENOMINATIONS } from '../types';
import { formatETB, round2 } from '../utils/formatters';
import { X, Calculator, ArrowRight } from 'lucide-react';

interface BundleCalculatorModalProps {
  currentVault: string;
  onApply: (denomId: string, col: 'p' | 'w' | 'l', mode: 'replace' | 'add', bundleTotal: number, pettyTotal: number) => void;
  onClose: () => void;
}

export const BundleCalculatorModal: React.FC<BundleCalculatorModalProps> = ({
  currentVault,
  onApply,
  onClose,
}) => {
  const [denomId, setDenomId] = useState('200');
  const [col, setCol] = useState<'p' | 'w' | 'l'>('l');
  const [mode, setMode] = useState<'replace' | 'add'>('replace');
  const [bundles, setBundles] = useState<number>(0);
  const [bricks, setBricks] = useState<number>(0);
  const [loose, setLoose] = useState<number>(0);

  const denomObj = DENOMINATIONS.find((d) => d.id === denomId) || DENOMINATIONS[0];
  const bundleTotal = round2(bundles * 1000 * denomObj.val);
  const pettyTotal = round2(((bricks * 100) + loose) * denomObj.val);
  const grandTotal = round2(bundleTotal + pettyTotal);

  const handleApply = () => {
    onApply(denomId, col, mode, bundleTotal, pettyTotal);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden">
        <div className="flex justify-between items-center px-5 py-3.5 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-amber-600" />
            <h3 className="font-bold text-slate-800 text-sm">
              Denomination Bundle Counter &amp; Auto-Router
            </h3>
          </div>
          <button onClick={onClose} className="p-1 rounded text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs font-semibold text-slate-700">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block mb-1 text-slate-600">Denomination (ETB):</label>
              <select
                value={denomId}
                onChange={(e) => setDenomId(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg font-bold text-slate-800 bg-white"
              >
                {DENOMINATIONS.map((d) => (
                  <option key={d.id} value={d.id}>
                    ETB {d.l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block mb-1 text-slate-600">Target CS-4 Column:</label>
              <select
                value={col}
                onChange={(e) => setCol(e.target.value as 'p' | 'w' | 'l')}
                className="w-full p-2 border border-slate-300 rounded-lg font-bold text-slate-800 bg-white"
              >
                <option value="p">Previous (Opening)</option>
                <option value="w">Withdrawal (To Teller)</option>
                <option value="l">Loading (From Teller)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block mb-1 text-slate-600">Entry Mode:</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as 'replace' | 'add')}
              className="w-full p-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
            >
              <option value="replace">Replace existing cell value</option>
              <option value="add">Add to existing cell value (+)</option>
            </select>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2.5">
            <div>
              <label className="block mb-1 text-slate-600">
                Bundles (1,000 pcs) → <strong className="text-blue-700">1. Bundle / Reserve Cash</strong>:
              </label>
              <input
                type="number"
                min="0"
                value={bundles || ''}
                onChange={(e) => setBundles(Math.max(0, parseInt(e.target.value) || 0))}
                placeholder="0"
                className="w-full p-2 border border-slate-300 rounded-lg font-mono font-bold text-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block mb-1 text-slate-600">
                Bricks (100 pcs) → <strong className="text-emerald-700">2. Loose &amp; Petty Cash</strong>:
              </label>
              <input
                type="number"
                min="0"
                value={bricks || ''}
                onChange={(e) => setBricks(Math.max(0, parseInt(e.target.value) || 0))}
                placeholder="0"
                className="w-full p-2 border border-slate-300 rounded-lg font-mono font-bold text-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block mb-1 text-slate-600">
                Loose Pieces → <strong className="text-emerald-700">2. Loose &amp; Petty Cash</strong>:
              </label>
              <input
                type="number"
                min="0"
                value={loose || ''}
                onChange={(e) => setLoose(Math.max(0, parseInt(e.target.value) || 0))}
                placeholder="0"
                className="w-full p-2 border border-slate-300 rounded-lg font-mono font-bold text-slate-800 text-sm"
              />
            </div>
          </div>

          {/* Subtotals Preview */}
          <div className="grid grid-cols-2 gap-2 pt-2">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-2.5 text-center">
              <div className="text-[10px] font-bold text-blue-700 uppercase">→ 1. Bundle / Reserve</div>
              <div className="text-sm font-black font-mono text-blue-900 mt-0.5">{formatETB(bundleTotal)} ETB</div>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 text-center">
              <div className="text-[10px] font-bold text-emerald-700 uppercase">→ 2. Loose &amp; Petty</div>
              <div className="text-sm font-black font-mono text-emerald-900 mt-0.5">{formatETB(pettyTotal)} ETB</div>
            </div>
          </div>

          <div className="bg-amber-100/70 border border-amber-300 rounded-lg p-3 flex justify-between items-center">
            <span className="font-black text-amber-900 uppercase">Total Amount:</span>
            <span className="text-lg font-black font-mono text-slate-900">{formatETB(grandTotal)} ETB</span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-bold hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold shadow flex items-center gap-1.5 cursor-pointer"
            >
              <span>Apply to {currentVault.toUpperCase()} Sheet</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
