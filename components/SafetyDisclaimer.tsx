'use client';

import { AlertTriangle } from 'lucide-react';

export default function SafetyDisclaimer() {
  return (
    <div className="bg-amber-500/10 border-l-4 border-amber-500 p-4 mb-6">
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
        <div>
          <h3 className="font-bold text-amber-400 mb-1">⚠️ SIMULATOR LIMITATIONS - EDUCATIONAL USE ONLY</h3>
          <p className="text-sm text-gray-300">
            This is a <strong>simplified simulator</strong> for educational purposes. Real marine engines have additional 
            safety systems, procedures, and considerations not represented here. <strong>Always refer to actual equipment 
            manuals and follow company procedures on real vessels.</strong> Do not rely solely on simulator training for 
            real-world operations.
          </p>
        </div>
      </div>
    </div>
  );
}
