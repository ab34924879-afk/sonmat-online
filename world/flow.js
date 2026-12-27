'use strict';

/*
 * R23 isolated prototype: deterministic bottleneck traffic reservations.
 * This module does not discover corridors or move game entities. The caller
 * must provide a stable corridor id, direction, width and body width.
 * Game integration is deliberately deferred until the model passes tests.
 */
class FlowTraffic {
  constructor({ clearance = 0.12, leaseSeconds = 3, maxWaitSeconds = 8 } = {}) {
    if (!(clearance >= 0) || !(leaseSeconds > 0) || !(maxWaitSeconds > 0)) throw new RangeError('invalid traffic settings');
    this.clearance = clearance;
    this.leaseSeconds = leaseSeconds;
    this.maxWaitSeconds = maxWaitSeconds;
    this.corridors = new Map();
    this.sequence = 0;
  }
  _corridor(id, width) {
    if (id == null || id === '') throw new TypeError('corridor id required');
    if (!(Number.isFinite(width) && width > 0)) throw new RangeError('corridor width must be positive');
    let c = this.corridors.get(id);
    if (!c) {
      c = { id, width, direction: null, occupants: new Map(), queue: new Map() };
      this.corridors.set(id, c);
    } else if (Math.abs(c.width - width) > 1e-6) throw new Error('corridor width changed while reservations are active');
    return c;
  }
  request({ id, corridorId, direction, corridorWidth, bodyWidth, distanceToEntrance = Infinity, now, deferGrant = false }) {
    if (id == null || id === '') throw new TypeError('entity id required');
    if (direction !== -1 && direction !== 1) throw new RangeError('direction must be -1 or 1');
    if (!(Number.isFinite(bodyWidth) && bodyWidth > 0 && Number.isFinite(now) && now >= 0)) throw new RangeError('invalid body width or time');
    const c = this._corridor(corridorId, corridorWidth);
    this._expire(c, now);
    if (bodyWidth + this.clearance > c.width + 1e-6) return { status: 'too_wide', token: null };
    if (c.occupants.has(id)) return { status: 'occupied', token: c.occupants.get(id).token };
    const prior = c.queue.get(id);
    if (!prior) c.queue.set(id, { id, direction, bodyWidth, distanceToEntrance: Number.isFinite(distanceToEntrance) ? Math.max(0, distanceToEntrance) : Infinity, requestedAt: now, seq: ++this.sequence, token: null });
    else if (prior.direction !== direction) {
      // Reversing direction loses the old queue position; no priority gaming.
      c.queue.delete(id);
      c.queue.set(id, { id, direction, bodyWidth, distanceToEntrance: Number.isFinite(arguments[0].distanceToEntrance) ? Math.max(0, arguments[0].distanceToEntrance) : Infinity, requestedAt: now, seq: ++this.sequence, token: null });
    } else { prior.bodyWidth = bodyWidth; if (Number.isFinite(distanceToEntrance)) prior.distanceToEntrance = Math.max(0, distanceToEntrance); }
    if (deferGrant) return { status: 'queued', token: null };
    return this._grant(c, now, id);
  }
  _grant(c, now, requestedId) {
    this._expire(c, now);
    const queued = [...c.queue.values()];
    if (!queued.length) return { status: 'queued', token: null };
    if (c.direction == null) {
      // Choose which direction owns the next empty corridor by oldest request,
      // then grant that direction's nearest-to-entrance entities first.
      queued.sort((a, b) => a.requestedAt - b.requestedAt || a.seq - b.seq);
      c.direction = queued[0].direction;
    }
    const q = queued.filter(item => item.direction === c.direction)
      .sort((a, b) => a.distanceToEntrance - b.distanceToEntrance || a.seq - b.seq);
    for (const item of q) {
      const token = item.token || `${c.id}:${item.id}:${item.seq}`;
      item.token = token;
      c.occupants.set(item.id, { token, bodyWidth: item.bodyWidth, direction: item.direction, expiresAt: now + this.leaseSeconds, entered: false });
      c.queue.delete(item.id);
      if (item.id === requestedId) return { status: 'granted', token, direction: item.direction, expiresAt: now + this.leaseSeconds };
    }
    const occ = c.occupants.get(requestedId);
    return occ ? { status: 'granted', token: occ.token, direction: occ.direction, expiresAt: occ.expiresAt } : { status: 'queued', token: null };
  }
  // Call once after collecting all entry requests for this simulation tick.
  // This makes nearest-to-entrance ordering independent of entity update order.
  flush(now) {
    if (!(Number.isFinite(now) && now >= 0)) throw new RangeError('invalid time');
    const results = [];
    for (const c of this.corridors.values()) {
      const before = new Set(c.occupants.keys());
      this._grant(c, now, null);
      for (const [id, o] of c.occupants) if (!before.has(id)) results.push({ corridorId: c.id, id, token: o.token, direction: o.direction });
    }
    return results;
  }
  enter({ corridorId, id, token, now }) {
    const c = this.corridors.get(corridorId); if (!c) return false;
    this._expire(c, now);
    const o = c.occupants.get(id); if (!o || o.token !== token) return false;
    o.entered = true; o.expiresAt = now + this.leaseSeconds; return true;
  }
  renew({ corridorId, id, token, now }) {
    const c = this.corridors.get(corridorId); if (!c) return false;
    this._expire(c, now);
    const o = c.occupants.get(id); if (!o || o.token !== token) return false;
    o.expiresAt = now + this.leaseSeconds; return true;
  }
  release({ corridorId, id, token, now }) {
    const c = this.corridors.get(corridorId); if (!c) return false;
    const o = c.occupants.get(id); if (!o || o.token !== token) return false;
    c.occupants.delete(id);
    if (!c.occupants.size) c.direction = null;
    this._grant(c, now, null); return true;
  }
  cancel({ corridorId, id }) {
    const c = this.corridors.get(corridorId); return !!c && c.queue.delete(id);
  }
  // Lifecycle cleanup for death, despawn, layer change or teleport. The caller
  // must invoke this only after confirming the entity is no longer in the corridor.
  releaseEntity(id, now) {
    let released = 0;
    for (const c of this.corridors.values()) {
      c.queue.delete(id);
      if (c.occupants.delete(id)) {
        released++;
        if (!c.occupants.size) c.direction = null;
        this._grant(c, now, null);
      }
    }
    return released;
  }
  removeCorridor(corridorId) {
    const c = this.corridors.get(corridorId);
    if (!c) return true;
    if (c.occupants.size || c.queue.size) return false;
    return this.corridors.delete(corridorId);
  }
  poll({ corridorId, id, now }) {
    const c = this.corridors.get(corridorId); if (!c) return { status: 'unknown' };
    this._grant(c, now, null);
    const o = c.occupants.get(id);
    if (o) return { status: 'granted', token: o.token, direction: o.direction, expiresAt: o.expiresAt };
    return c.queue.has(id) ? { status: 'queued', token: null } : { status: 'unknown' };
  }
  _expire(c, now) {
    for (const [id, o] of c.occupants) {
      // Never expire an entity already inside: that could admit opposing traffic
      // while its body is still physically in the corridor. Release only on exit.
      if (!o.entered && o.expiresAt <= now) c.occupants.delete(id);
    }
    if (!c.occupants.size) c.direction = null;
  }
  snapshot(corridorId, now = 0) {
    const c = this.corridors.get(corridorId); if (!c) return null;
    this._expire(c, now);
    return {
      id: c.id, width: c.width, direction: c.direction,
      occupants: [...c.occupants.entries()].map(([id, o]) => ({ id, ...o })),
      queue: [...c.queue.values()].sort((a, b) => a.requestedAt - b.requestedAt || a.seq - b.seq).map(({ id, direction, bodyWidth, distanceToEntrance, requestedAt, seq }) => ({ id, direction, bodyWidth, distanceToEntrance, requestedAt, seq }))
    };
  }
}
if (typeof module !== 'undefined') module.exports = { FlowTraffic };
if (typeof window !== 'undefined') window.FlowTraffic = FlowTraffic;
