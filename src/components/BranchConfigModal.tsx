import React, { useState, useRef } from 'react';
import { BranchConfig } from '../types';
import { UploadCloud, Image as ImageIcon, Trash2, X, Check } from 'lucide-react';

interface BranchConfigModalProps {
  config: BranchConfig;
  onSave: (newConfig: BranchConfig) => void;
  onClose: () => void;
}

export const BranchConfigModal: React.FC<BranchConfigModalProps> = ({
  config,
  onSave,
  onClose,
}) => {
  const [formData, setFormData] = useState<BranchConfig>({ ...config });
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'insuranceLimit' ? parseFloat(value) || 0 : value,
    }));
  };

  const processFile = (file: File) => {
    setErrorMsg('');
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please upload an image file (PNG, JPG, SVG, WebP).');
      return;
    }
    // Limit to ~2MB
    if (file.size > 2.5 * 1024 * 1024) {
      setErrorMsg('Image size should be under 2.5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      if (base64) {
        setFormData((prev) => ({ ...prev, logoUrl: base64 }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const removeLogo = () => {
    setFormData((prev) => ({ ...prev, logoUrl: '' }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2">
            <span className="text-xl">⚙️</span>
            <div>
              <h3 className="font-bold text-slate-800 text-base">Branch Profile &amp; Risk Parameters</h3>
              <p className="text-xs text-slate-500">Configure bank identity, authorized officers, holding limit &amp; logo</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs font-semibold text-slate-700 flex-1">
          {/* Logo Drag & Drop Upload Section */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-800 flex justify-between items-center">
              <span>Bank / Branch Logo (Official Header &amp; Reports):</span>
              {formData.logoUrl && (
                <button
                  type="button"
                  onClick={removeLogo}
                  className="text-red-600 hover:underline flex items-center gap-1 font-bold text-[11px]"
                >
                  <Trash2 className="w-3 h-3" /> Remove Custom Logo
                </button>
              )}
            </label>

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center gap-2 transition cursor-pointer text-center ${
                isDragging
                  ? 'border-amber-500 bg-amber-50/50'
                  : 'border-slate-300 hover:border-amber-500/70 bg-slate-50/70 hover:bg-white'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileInputChange}
                className="hidden"
              />

              {formData.logoUrl ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="p-2 bg-white rounded-lg border border-slate-200 shadow-xs max-h-24 flex items-center justify-center">
                    <img
                      src={formData.logoUrl}
                      alt="Bank Logo"
                      className="max-h-20 max-w-[240px] object-contain"
                    />
                  </div>
                  <span className="text-[11px] text-emerald-700 font-bold flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Custom Logo Loaded (Drag new image or click to replace)
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1.5 py-2">
                  <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-700">
                    <UploadCloud className="w-5 h-5" />
                  </div>
                  <div className="text-xs font-bold text-slate-800">
                    Drag and drop your Bank Logo here, or <span className="text-amber-600 underline">browse</span>
                  </div>
                  <p className="text-[10px] text-slate-500 font-normal">
                    Supports PNG, JPG, SVG, WebP with transparency (Max 2.5MB)
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFormData((prev) => ({
                        ...prev,
                        logoUrl: '/src/assets/images/siinqee_gold_emblem_1797709928640.jpg',
                      }));
                    }}
                    className="mt-1 px-3 py-1 rounded bg-amber-50 hover:bg-amber-100 border border-amber-300 text-[11px] font-bold text-amber-900 flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>✨ Use Official Siinqee Gold Emblem</span>
                  </button>
                </div>
              )}
            </div>
            {errorMsg && <p className="text-red-600 text-[11px]">{errorMsg}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block mb-1 text-slate-600">Branch Name:</label>
              <input
                type="text"
                name="branchName"
                value={formData.branchName}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block mb-1 text-slate-600">Branch Code:</label>
              <input
                type="text"
                name="branchCode"
                value={formData.branchCode}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block mb-1 text-slate-600">District / Region:</label>
              <input
                type="text"
                name="district"
                value={formData.district}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block mb-1 text-slate-600">Vault Insurance Holding Limit (ETB):</label>
              <input
                type="number"
                name="insuranceLimit"
                value={formData.insuranceLimit}
                onChange={handleInputChange}
                min="0"
                step="1000"
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block mb-1 text-slate-600">Chief Cashier / Custodian Name:</label>
              <input
                type="text"
                name="cashierName"
                value={formData.cashierName}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block mb-1 text-slate-600">SCSO-CASH (Sr. Customer Service Officer - Cash):</label>
              <input
                type="text"
                name="scsoName"
                value={formData.scsoName || 'SCSO Cash Custodian'}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block mb-1 text-slate-600">Branch Manager / Supervisor Name:</label>
              <input
                type="text"
                name="managerName"
                value={formData.managerName}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block mb-1 text-slate-600">Supervisor Lock PIN (Dual-Control):</label>
              <input
                type="password"
                name="managerPin"
                value={formData.managerPin}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-bold hover:bg-slate-100 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold text-xs shadow transition cursor-pointer"
            >
              Save Parameters
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
