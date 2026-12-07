import React from 'react';

const RING_CLASSES = {
  red: 'focus:ring-red-500',
  emerald: 'focus:ring-emerald-500',
  amber: 'focus:ring-amber-500',
};

export const inputClass = (ringColor = 'red') =>
  `w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 ${RING_CLASSES[ringColor] || RING_CLASSES.red} disabled:opacity-50`;

export const FormField = ({ label, error, hint, children }) => (
  <div>
    {label && (
      <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
        {label}
      </label>
    )}
    {children}
    {hint && <p className="text-[11px] text-slate-500 mt-1">{hint}</p>}
    {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
  </div>
);

export const IconInput = ({ icon: Icon, className = '', ...props }) => (
  <div className="relative">
    <input
      {...props}
      className={`w-full bg-slate-900 border border-slate-700/80 rounded-xl px-4 py-2.5 pl-10 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 transition-all ${className}`}
    />
    {Icon && <Icon className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />}
  </div>
);

export const ModalActions = ({ onCancel, submitLabel, submitClassName = 'bg-red-600 hover:bg-red-500 text-white' }) => (
  <div className="pt-2 flex justify-end space-x-3">
    <button
      type="button"
      onClick={onCancel}
      className="px-4 py-2 bg-slate-800 text-slate-300 text-xs rounded-xl hover:bg-slate-700"
    >
      Cancel
    </button>
    <button
      type="submit"
      className={`px-5 py-2 font-bold text-xs rounded-xl ${submitClassName}`}
    >
      {submitLabel}
    </button>
  </div>
);
