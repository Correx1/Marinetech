import { NextRequest, NextResponse } from 'next/server';
import { equipmentManager } from '@/lib/equipmentManagerSingleton';

export async function GET() {
  return NextResponse.json({
    systemState: equipmentManager.getSystemState(),
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { action, equipmentId, lubeOilPressure, startingAirPressure } = body;

  if (action === 'start') {
    const result = await equipmentManager.startEquipment(
      equipmentId,
      lubeOilPressure || 0,
      startingAirPressure || 0
    );
    return NextResponse.json(result);
  }

  if (action === 'stop') {
    const result = await equipmentManager.stopEquipment(equipmentId);
    return NextResponse.json(result);
  }

  if (action === 'checkInterlocks') {
    const interlocks = equipmentManager.checkInterlocks(
      equipmentId,
      lubeOilPressure || 0,
      startingAirPressure || 0
    );
    return NextResponse.json({ interlocks });
  }

  if (action === 'getState') {
    return NextResponse.json({
      systemState: equipmentManager.getSystemState(),
    });
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}

// Export the equipment manager for use in SSE stream
export { equipmentManager };
