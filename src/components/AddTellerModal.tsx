import React, { useState } from 'react';
import { TellerRecord } from '../types';
import { num } from '../utils/formatters';
import { X } from 'lucide-react';

interface AddTellerModalProps {
  initialData?: TellerRecord | null;
  tellerIndex?: number;
  onSave: (record: Partial<TellerRecord>, index?: number) => void;
  onClose: () => void;
}

export const AddTellerModal: React.FC<AddTellerModalProps> = ({
  initialData,
  tellerIndex,
  onSave,
  onClose,
}) => {
  const [type, setType] = useState<'TELLER' | 'ATM'>(initialData?.type || 'TELLER');
  const [vault, setVault] = useState<'conv' | 'ihsan'>(initialData?.vault || 'conv');
  const [id, setId] = useState(initialData?.id || '');
  const [name, setName] = useState(initialData?.name || '');
  const [deposits, setDeposits] = useState(initialData?.deposits || 0);
  const [withdrawals, setWithdrawals] = useState(initialData?.withdrawals || 0);
  const [advance, setAdvance] = useState(initialData?.advance || 0);
  const [turnin, setTurnin] = useState(initialData?.turnin || 0);
  const [notes, setNotes] = useState(initialData?.notes || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!id.trim() || !name.trim()) {
      alert('Please enter Terminal ID and Operator Name.');
      return;
    }

    onSave(
      {
        type,
        vault,
        id: id.trim(),
        name: name.trim(),
        deposits: num(deposits),
        withdrawals: num(withdrawals),
        advance: num(advance),
        turnin: num(turnin),
        notes: notes.trim(),
      },
      tellerIndex
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden">
        <div className="flex justify-between items-center px-5 py-3.5 border-b border-slate-100 bg-slate-50">
          <h3 className="font-bold text-slate-900 text-sm">
            {initialData ? `Edit Terminal: ${initialData.id}` : 'Register Teller / ATM Terminal'}
          </h3>
          <button onClick={onClose} className="p-1 rounded text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3 text-xs text-slate-700 font-semibold">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block mb-1 text-slate-600">Terminal Type:</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as 'TELLER' | 'ATM')}
                className="w-full p-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              >
                <option value="TELLER">Teller Window</option>
                <option value="ATM">ATM Terminal</option>
              </select>
            </div>
            <div>
              <label className="block mb-1 text-slate-600">Target Vault:</label>
              <select
                value={vault}
                onChange={(e) => setVault(e.target.value as 'conv' | 'ihsan')}
                className="w-full p-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              >
                <option value="conv">Conventional Vault</option>
                <option value="ihsan">Ihsan Islamic Vault</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block mb-1 text-slate-600">Terminal ID:</label>
              <input
                type="text"
                required
                value={id}
                onChange={(e) => setId(e.target.value)}
                placeholder="e.g. TLR-01 or ATM-01"
                className="w-full p-2 border border-slate-300 rounded-lg font-bold text-slate-800"
              />
            </div>
            <div>
              <label className="block mb-1 text-slate-600">Operator / Custodian:</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Chaltu Kebede"
                className="w-full p-2 border border-slate-300 rounded-lg font-bold text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block mb-1 text-emerald-800">Cash Deposits (Customer In):</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={deposits || ''}
                onChange={(e) => setDeposits(parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                className="w-full p-2 border border-slate-300 rounded-lg font-mono font-bold text-slate-800"
              />
            </div>
            <div>
              <label className="block mb-1 text-red-800">Cash Withdrawals (Customer Out):</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={withdrawals || ''}
                onChange={(e) => setWithdrawals(parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                className="w-full p-2 border border-slate-300 rounded-lg font-mono font-bold text-slate-800"
              />
            </div>
          </div>

          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-500">
            💡 <strong>Opening Advance</strong> and <strong>End Closing Return</strong> can be updated with exact denominations anytime via the <strong>🧮 Denoms</strong> button.
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block mb-1 text-slate-600">Opening Advance (ETB):</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={advance || ''}
                onChange={(e) => setAdvance(parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                className="w-full p-2 border border-slate-300 rounded-lg font-mono font-bold text-slate-800"
              />
            </div>
            <div>
              <label className="block mb-1 text-slate-600">End Closing Return (ETB):</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={turnin || ''}
                onChange={(e) => setTurnin(parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                className="w-full p-2 border border-slate-300 rounded-lg font-mono font-bold text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block mb-1 text-slate-600">Remarks / Notes (Optional):</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Cassette refill / Handover remark"
              className="w-full p-2 border border-slate-300 rounded-lg text-slate-800"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-bold hover:bg-slate-100 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold text-xs shadow cursor-pointer"
            >
              Save Terminal Record
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
