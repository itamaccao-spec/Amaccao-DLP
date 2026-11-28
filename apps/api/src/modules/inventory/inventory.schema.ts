import { z } from 'zod';

export const inventorySchema = z.object({
  hardware: z.record(z.unknown()).optional(),
  software: z.array(z.record(z.unknown())).max(5000).optional(),
});

export type InventoryDto = z.infer<typeof inventorySchema>;
