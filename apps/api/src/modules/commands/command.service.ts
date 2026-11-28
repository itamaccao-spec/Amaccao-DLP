import { commandRepository } from './command.repository.js';
import type { EnqueueDto, ResultDto } from './command.schema.js';

export const commandService = {
  enqueue(data: EnqueueDto, createdBy: string) {
    return commandRepository.create({
      deviceId: data.deviceId,
      type: data.type,
      args: data.args ?? null,
      createdBy,
    });
  },

  pending(deviceId: number) {
    return commandRepository.pendingForDevice(deviceId);
  },

  async complete(id: number, deviceId: number, data: ResultDto) {
    const row = await commandRepository.markResult(id, deviceId, data.status, data.result ?? null);
    return { updated: row !== null };
  },

  list(deviceId: number) {
    return commandRepository.listForDevice(deviceId);
  },
};
