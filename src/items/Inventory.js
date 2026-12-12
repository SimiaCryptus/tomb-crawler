import { CONFIG } from '../config.js';

export const DEVICE_TYPES = ['bomb', 'fireball', 'strength'];
export const ACTIVE_DEVICE_TYPES = ['bomb', 'fireball'];

export class Inventory {
  constructor(chargesPerPickup = CONFIG.PICKUP_CHARGES) {
    this.counts = { bomb: 0, fireball: 0, strength: 0 };
    this.selected = 0;
    this.chargesPerPickup = Math.max(1, Math.round(chargesPerPickup || CONFIG.PICKUP_CHARGES));
  }

  get selectedType() {
    return DEVICE_TYPES[this.selected];
  }

  capFor(type) {
    const base = CONFIG.INVENTORY_CAPS[type] || 9;
    return Math.max(base, this.chargesPerPickup * 3);
  }

  add(type, n = this.chargesPerPickup) {
    if (!(type in this.counts)) return false;
    const cap = this.capFor(type);
    if (this.counts[type] >= cap) return false;
    this.counts[type] = Math.min(cap, this.counts[type] + n);
    return true;
  }

  select(i) {
    if (i >= 0 && i < DEVICE_TYPES.length) this.selected = i;
  }

  cycle() {
    this.selected = (this.selected + 1) % DEVICE_TYPES.length;
  }

  consume(type) {
    if (this.counts[type] <= 0) return false;
    this.counts[type]--;
    return true;
  }
}
