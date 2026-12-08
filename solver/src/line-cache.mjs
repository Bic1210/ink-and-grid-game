// Zero-GC open-addressing Line Solution Cache for lines up to length 128.
// Key: (lineId, packed 2-bit-per-cell input state).
// Value: status (0=contradiction, 1=valid) + packed 2-bit-per-cell output state.

export class LineCache {
  constructor(powerOf2 = 16) {
    this.size = 1 << powerOf2;
    this.mask = this.size - 1;
    // 5 uint32 words hold up to 80 cells (2 bits/cell) -> 160 bits.
    this.tags = new Int32Array(this.size).fill(-1); // lineId, -1 = empty
    this.inWords = new Uint32Array(this.size * 5);
    this.outWords = new Uint32Array(this.size * 5);
    this.valid = new Uint8Array(this.size);
    this.tmp = new Uint32Array(5);
    this.hits = 0;
    this.misses = 0;
  }

  clear() {
    this.tags.fill(-1);
    this.hits = 0;
    this.misses = 0;
  }

  _packAndHash(lineId, line, len) {
    const tmp = this.tmp;
    tmp[0] = 0; tmp[1] = 0; tmp[2] = 0; tmp[3] = 0; tmp[4] = 0;
    for (let i = 0; i < len; i++) {
      tmp[i >>> 4] |= (line[i] & 3) << ((i & 15) << 1);
    }
    let h = (lineId * 0x9e3779b1) | 0;
    h = Math.imul(h ^ tmp[0], 0x85ebca6b);
    h = Math.imul(h ^ tmp[1], 0xc2b2ae35);
    h = Math.imul(h ^ tmp[2], 0x27d4eb2f);
    h = Math.imul(h ^ tmp[3], 0x165667b1);
    h = Math.imul(h ^ tmp[4], 0x9e3779b9);
    h ^= h >>> 16;
    return h & this.mask;
  }

  lookup(lineId, line, len, out) {
    let idx = this._packAndHash(lineId, line, len);
    const tmp = this.tmp;
    const tags = this.tags;
    const inW = this.inWords;

    for (let probe = 0; probe < 8; probe++) {
      const tag = tags[idx];
      if (tag === -1) return -1; // miss
      if (tag === lineId) {
        const off = idx * 5;
        if (
          inW[off] === tmp[0] &&
          inW[off + 1] === tmp[1] &&
          inW[off + 2] === tmp[2] &&
          inW[off + 3] === tmp[3] &&
          inW[off + 4] === tmp[4]
        ) {
          this.hits++;
          if (this.valid[idx] === 0) return 0; // cached contradiction
          const outW = this.outWords;
          for (let i = 0; i < len; i++) {
            out[i] = (outW[off + (i >>> 4)] >>> ((i & 15) << 1)) & 3;
          }
          return 1;
        }
      }
      idx = (idx + 1) & this.mask;
    }
    return -1;
  }

  store(lineId, len, isValid, out) {
    this.misses++;
    let idx = this._packAndHash(lineId, null, 0);
    // Note: _packAndHash overwrote this.tmp if called with len=0, so don't call it!
  }

  storeFromTmp(lineId, len, isValid, out) {
    this.misses++;
    const tmp = this.tmp;
    let h = (lineId * 0x9e3779b1) | 0;
    h = Math.imul(h ^ tmp[0], 0x85ebca6b);
    h = Math.imul(h ^ tmp[1], 0xc2b2ae35);
    h = Math.imul(h ^ tmp[2], 0x27d4eb2f);
    h = Math.imul(h ^ tmp[3], 0x165667b1);
    h = Math.imul(h ^ tmp[4], 0x9e3779b9);
    h ^= h >>> 16;
    let idx = h & this.mask;

    const tags = this.tags;
    let target = idx;
    for (let probe = 0; probe < 8; probe++) {
      const cur = (idx + probe) & this.mask;
      if (tags[cur] === -1) {
        target = cur;
        break;
      }
      if (tags[cur] === lineId) {
        const off = cur * 5;
        if (
          this.inWords[off] === tmp[0] &&
          this.inWords[off + 1] === tmp[1] &&
          this.inWords[off + 2] === tmp[2] &&
          this.inWords[off + 3] === tmp[3] &&
          this.inWords[off + 4] === tmp[4]
        ) {
          target = cur;
          break;
        }
      }
    }

    tags[target] = lineId;
    this.valid[target] = isValid ? 1 : 0;
    const off = target * 5;
    this.inWords[off] = tmp[0];
    this.inWords[off + 1] = tmp[1];
    this.inWords[off + 2] = tmp[2];
    this.inWords[off + 3] = tmp[3];
    this.inWords[off + 4] = tmp[4];

    if (isValid) {
      const outW = this.outWords;
      outW[off] = 0; outW[off + 1] = 0; outW[off + 2] = 0; outW[off + 3] = 0; outW[off + 4] = 0;
      for (let i = 0; i < len; i++) {
        outW[off + (i >>> 4)] |= (out[i] & 3) << ((i & 15) << 1);
      }
    }
  }
}
