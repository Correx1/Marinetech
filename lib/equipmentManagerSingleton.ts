import { EquipmentManager, INITIAL_SYSTEM_STATE } from '@/lib/equipmentManager';

// Create a TRUE singleton using global variable to persist across hot reloads
declare global {
  var equipmentManagerInstance: EquipmentManager | undefined;
}

// Use existing instance or create new one
export const equipmentManager = global.equipmentManagerInstance ?? new EquipmentManager(INITIAL_SYSTEM_STATE);

// Store in global for reuse
if (!global.equipmentManagerInstance) {
  global.equipmentManagerInstance = equipmentManager;
}
