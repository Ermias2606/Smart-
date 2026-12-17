import React, { useState } from 'react';
import { X, Lock, ShieldAlert } from 'lucide-react';

interface SupervisorAuthModalProps {
  managerName: string;
  expectedPin: string;
  onAuthorize: () => void;
  onClose: () => void;
}

export const SupervisorAuthModal: React.FC<SupervisorAuthModalProps> = ({
  managerName,
  expectedPin,
  onAuthorize,
  onClose,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === expectedPin) {
      onAuthorize();
      onClose();
    } else {
      setError('❌ Authentication Failed: Invalid Supervisor PIN.');
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full border border-slate-200 overflow-hidden">
        <div className="flex justify-between items-center px-5 py-3.5 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-amber-600" />
            <h3 className="font-bold text-slate-800 text-sm">Supervisor Dual-Control Sign-Off</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs text-slate-700">
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 flex gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed">
              Branch policy requires supervisor authentication by <strong>{managerName}</strong> to lock daily vault books.
            </p>
          </div>

          <div>
            <label className="block mb-1 font-bold text-slate-700">Supervisor Lock PIN:</label>
            <input
              type="password"
              autoFocus
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setError('');
              }}
              placeholder="Enter PIN"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono tracking-widest text-center font-bold focus:border-amber-500"
            />
          </div>

          {error && <p className="text-red-600 font-bold text-[11px] text-center">{error}</p>}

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
              className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow cursor-pointer"
            >
              Authorize &amp; Lock
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
