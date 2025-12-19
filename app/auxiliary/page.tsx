'use client';

import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { useRealtimeData } from '@/hooks/useRealtimeData';
import { Wind, Zap, Droplets } from 'lucide-react';
import EquipmentControl from '@/components/controls/EquipmentControl';

export default function AuxiliaryPage() {
  const { systemState, startEquipment, stopEquipment } = useGlobalSystem();
  const { data } = useRealtimeData();

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a1628]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-cyan-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading auxiliary systems...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a1628] text-gray-100 p-6">
      {/* Generators */}
      <section className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <Zap className="w-6 h-6 text-cyan-400" />
          <h2 className="text-2xl font-bold">Diesel Generators</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {systemState.generators.map((gen) => (
            <EquipmentControl
              key={gen.id}
              equipment={gen}
              onStart={() => startEquipment(gen.id)}
              onStop={() => stopEquipment(gen.id)}
            />
          ))}
        </div>
      </section>

      {/* Pumps */}
      <section className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <Droplets className="w-6 h-6 text-cyan-400" />
          <h2 className="text-2xl font-bold">Auxiliary Pumps</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <EquipmentControl
            equipment={systemState.fuelTransferPump}
            onStart={() => startEquipment('fuel-transfer-pump')}
            onStop={() => stopEquipment('fuel-transfer-pump')}
          />
          <EquipmentControl
            equipment={systemState.ballastPump}
            onStart={() => startEquipment('ballast-pump')}
            onStop={() => stopEquipment('ballast-pump')}
          />
          <EquipmentControl
            equipment={systemState.firePump}
            onStart={() => startEquipment('fire-pump')}
            onStop={() => stopEquipment('fire-pump')}
          />
        </div>
      </section>

      {/* Generator Performance */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Wind className="w-6 h-6 text-cyan-400" />
          <h2 className="text-2xl font-bold">Generator Performance</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {data.auxiliary.generators.map((gen) => (
            <div key={gen.id} className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-6">
              <h3 className="font-semibold mb-4">Generator {gen.id}</h3>
              {gen.running ? (
                <div className="space-y-3">
                  <div>
                    <div className="text-xs text-gray-400">Load</div>
                    <div className="text-3xl font-bold text-cyan-400">{gen.load.toFixed(1)}%</div>
                    <div className="w-full bg-gray-700 rounded-full h-2 mt-2">
                      <div
                        className="bg-cyan-500 h-2 rounded-full transition-all"
                        style={{ width: `${gen.load}%` }}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-xs text-gray-400">Power</div>
                      <div className="font-semibold">{gen.power} kW</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-400">Frequency</div>
                      <div className="font-semibold">{gen.frequency.toFixed(1)} Hz</div>
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-400">Running Hours</div>
                    <div className="font-mono">{gen.runningHours.toFixed(1)} hrs</div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <p>Generator Stopped</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
