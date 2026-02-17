import type { CarrierAdapter, CarrierId } from './carrier-adapter.js';

export class CarrierRegistry {
  private readonly adapters = new Map<CarrierId, CarrierAdapter>();

  register(adapter: CarrierAdapter): void {
    this.adapters.set(adapter.carrierId, adapter);
  }

  get(carrierId: CarrierId): CarrierAdapter | undefined {
    return this.adapters.get(carrierId);
  }

  getAll(): CarrierAdapter[] {
    return Array.from(this.adapters.values());
  }

  has(carrierId: CarrierId): boolean {
    return this.adapters.has(carrierId);
  }
}
