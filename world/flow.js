'use strict';

/*
 * R23 isolated prototype: deterministic bottleneck traffic reservations.
 * This module does not discover corridors or move game entities. The caller
 * must provide a stable corridor id, direction, width and body width.
 * Game integration is deliberately deferred until the model passes tests.
 */
class FlowTraffic {
  constructor({ clearance = 0.12, leaseSeconds = 3, maxWaitSeconds = 8 } = {}) {
    if (!(Number.isFinite(clearance) && clearance >= 0 && Number.isFinite(leaseSeconds) && leaseSeconds > 0 && Number.isFinite(maxWaitSeconds) && maxWaitSeconds > 0)) throw new RangeError('invalid traffic settings');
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
      c = { id, width, direction: null, lastDirection: null, lastNow: 0, occupants: new Map(), queue: new Map() };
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
    const existing = c.occupants.get(id);
    if (bodyWidth + this.clearance > c.width + 1e-6) {
      // A changed body may no longer fit. Never evict an actual entered body.
      c.queue.delete(id);
      if (existing?.entered) return { status: 'occupied', token: existing.token, direction: existing.direction };
      if (existing) c.occupants.delete(id);
      if (!c.occupants.size) c.direction = null;
      if (!deferGrant) this._grant(c, now, null);
      return { status: 'too_wide', token: null };
    }
    if (existing) return { status: 'occupied', token: existing.token, direction: existing.direction };
    const prior = c.queue.get(id);
    if (!prior) c.queue.set(id, { id, direction, bodyWidth, distanceToEntrance: Number.isFinite(distanceToEntrance) ? Math.max(0, distanceToEntrance) : Infinity, requestedAt: now, seq: ++this.sequence, token: null });
    else if (prior.direction !== direction) {
      // Reversing direction loses the old queue position; no priority gaming.
      c.queue.delete(id);
      c.queue.set(id, { id, direction, bodyWidth, distanceToEntrance: Number.isFinite(distanceToEntrance) ? Math.max(0, distanceToEntrance) : Infinity, requestedAt: now, seq: ++this.sequence, token: null });
    } else { prior.bodyWidth = bodyWidth; if (Number.isFinite(distanceToEntrance)) prior.distanceToEntrance = Math.max(0, distanceToEntrance); }
    if (deferGrant) return { status: 'queued', token: null };
    return this._grant(c, now, id);
  }
  _oppositeWaitingSince(c, direction) {
    let oldest = Infinity;
    for (const item of c.queue.values()) if (item.direction === -direction) oldest = Math.min(oldest, item.requestedAt);
    return oldest;
  }
  _draining(c, now) {
    return c.direction != null && now >= this._oppositeWaitingSince(c, c.direction) + this.maxWaitSeconds;
  }
  _grant(c, now, requestedId) {
    this._expire(c, now);
    const queued = [...c.queue.values()];
    if (!queued.length) return { status: 'queued', token: null };
    if (c.direction != null && this._draining(c, now)) {
      // Close admission (not the physical passage). Current reservations and
      // entered bodies may finish; never force a monster out or flip its direction.
      return { status: 'queued', token: null };
    }
    if (c.direction == null) {
      // Hand the empty passage to the opposite waiting cohort when possible,
      // even if another same-direction request has an older timestamp.
      const other = c.lastDirection == null ? [] : queued.filter(item => item.direction === -c.lastDirection);
      const eligible = other.length ? other : queued;
      eligible.sort((a, b) => a.requestedAt - b.requestedAt || a.seq - b.seq);
      c.direction = eligible[0].direction;
      c.lastDirection = c.direction;
    }
    const q = queued.filter(item => item.direction === c.direction)
      .sort((a, b) => a.distanceToEntrance - b.distanceToEntrance || a.seq - b.seq);
    // Dispatch the whole eligible cohort, never just the requesting ID.
    // This grants direction only: physical spacing still requires R22 collision checks.
    for (const item of q) {
      const token = item.token || `${c.id}:${item.id}:${item.seq}`;
      c.occupants.set(item.id, { token, bodyWidth: item.bodyWidth, direction: item.direction, expiresAt: now + this.leaseSeconds, entered: false });
      c.queue.delete(item.id);
    }
    const occ = c.occupants.get(requestedId);
    return occ ? { status: 'granted', token: occ.token, direction: occ.direction, expiresAt: occ.expiresAt } : { status: 'queued', token: null };
  }
  // Call once after collecting all entry requests for this simulation tick.
  // This makes nearest-to-entrance ordering independent of entity update order.
  flush(now) {
    this._validateAllTimes(now);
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
    // Prevent an entity outside the passage from holding the gate forever.
    if (!o.entered && this._draining(c, now)) return false;
    o.expiresAt = now + this.leaseSeconds; return true;
  }
  release({ corridorId, id, token, now }) {
    const c = this.corridors.get(corridorId); if (!c) return false;
    this._expire(c, now);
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
    this._validateAllTimes(now);
    for (const c of this.corridors.values()) {
      this._expire(c, now);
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
  _validateTime(now) {
    if (!(Number.isFinite(now) && now >= 0)) throw new RangeError('invalid time');
  }
  _validateAllTimes(now) {
    this._validateTime(now);
    for (const c of this.corridors.values()) if (now < c.lastNow) throw new RangeError('time moved backwards');
  }
  _expire(c, now) {
    this._validateTime(now);
    if (now < c.lastNow) throw new RangeError('time moved backwards');
    c.lastNow = now;
    for (const [id, o] of c.occupants) {
      // Never expire an entity already inside: that could admit opposing traffic
      // while its body is still physically in the corridor. Release only on exit.
      if (!o.entered && o.expiresAt <= now) c.occupants.delete(id);
    }
    if (!c.occupants.size) c.direction = null;
  }
  snapshot(corridorId, now) {
    const c = this.corridors.get(corridorId); if (!c) return null;
    // Read-only by default. Explicit simulation time may expire unentered leases.
    if (now !== undefined) this._expire(c, now);
    return {
      id: c.id, width: c.width, direction: c.direction, draining: this._draining(c, c.lastNow),
      occupants: [...c.occupants.entries()].map(([id, o]) => ({ id, ...o })),
      queue: [...c.queue.values()].sort((a, b) => a.requestedAt - b.requestedAt || a.seq - b.seq).map(({ id, direction, bodyWidth, distanceToEntrance, requestedAt, seq }) => ({ id, direction, bodyWidth, distanceToEntrance, requestedAt, seq }))
    };
  }
}
if (typeof module !== 'undefined') module.exports = { FlowTraffic };
if (typeof window !== 'undefined') window.FlowTraffic = FlowTraffic;
