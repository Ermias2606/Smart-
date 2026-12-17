import React, { useState } from 'react';
import { FXRate } from '../types';
import { X, RefreshCw } from 'lucide-react';

interface FXRatesModalProps {
  rates: Record<string, FXRate>;
  onSave: (newRates: Record<string, FXRate>) => void;
  onClose: () => void;
}

export const FXRatesModal: React.FC<FXRatesModalProps> = ({ rates, onSave, onClose }) => {
  const [draftRates, setDraftRates] = useState<Record<string, FXRate>>({ ...rates });

  const handleRateChange = (code: string, val: string) => {
    const rateNum = parseFloat(val) || 0;
    setDraftRates((prev) => ({
      ...prev,
      [code]: { ...prev[code], rate: rateNum },
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draftRates);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full border border-slate-200 overflow-hidden">
        <div className="flex justify-between items-center px-5 py-3.5 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-slate-800 text-sm">Update NBE Indicative Buying Rates</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3 text-xs text-slate-700">
          <p className="text-[11px] text-slate-500">
            Enter the latest daily National Bank of Ethiopia (NBE) indicative foreign exchange conversion rates against Ethiopian Birr (ETB).
          </p>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {Object.keys(draftRates).map((code) => (
              <div key={code} className="flex justify-between items-center bg-slate-50 p-2 rounded-lg border border-slate-200">
                <div>
                  <span className="font-black text-slate-900 font-mono">{code}</span>
                  <div className="text-[10px] text-slate-500">{draftRates[code].name}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={draftRates[code].rate}
                    onChange={(e) => handleRateChange(code, e.target.value)}
                    className="w-24 px-2 py-1 text-right border border-slate-300 rounded font-mono font-bold text-xs"
                  />
                  <span className="text-[10px] font-bold text-slate-400">ETB</span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-bold hover:bg-slate-100 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow"
            >
              Update FX Rates
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
