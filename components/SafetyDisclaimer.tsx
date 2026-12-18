'use client';

import { AlertCircle } from 'lucide-react';

export default function SafetyDisclaimer() {
  return (
    <div className="bg-[#0d1729]/60 border border-slate-800 rounded-xl px-4 py-3">
      <div className="flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-400 leading-relaxed">
          <span className="font-medium text-slate-300">Educational Simulator Notice:</span>{' '}
          Simplified training environment modeled after a MAN B&amp;W 6S50ME-C engine room. Always
          follow official vessel manuals and company SMS procedures in real-world operations.
        </p>
      </div>
    </div>
  );
}
