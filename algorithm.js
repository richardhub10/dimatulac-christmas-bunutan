/**
 * Dimatulac Family Reunion — Constrained Secret Santa (Bunutan) Solver
 *
 * Guarantees:
 * 1. Strict Group Separation (Adults <-> Adults, Kids <-> Kids)
 * 2. No Self-Draw (giver.id !== recipient.id)
 * 3. Same-Family Exclusion (giver.family !== recipient.family)
 * 4. 1-to-1 Bijection (every participant gives once and receives once)
 * 5. Deterministic seeded PRNG + MRV Backtracking Solver (zero deadlocks)
 */
(function (global) {
  'use strict';

  const DEFAULT_SEED = 'DIMATULAC-2026-CHRISTMAS';

  /**
   * Hash string into a 32-bit unsigned seed (FNV-1a / xmur3 style)
   */
  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    const text = String(str);
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    h += h << 13;
    h ^= h >>> 7;
    h += h << 3;
    h ^= h >>> 17;
    h += h << 5;
    return h >>> 0;
  }

  /**
   * Mulberry32 deterministic PRNG returning floats in [0, 1)
   */
  function createPRNG(seedStr) {
    let state = hashSeed(seedStr) || 0x9e3779b9;
    return function nextRandom() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * In-place Fisher-Yates shuffle using provided PRNG
   */
  function shuffle(array, rng) {
    const arr = array.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  /**
   * Generate a human-friendly random seed string
   */
  function generateRandomSeed() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const bytes = new Uint8Array(6);
      crypto.getRandomValues(bytes);
      for (let i = 0; i < bytes.length; i++) {
        suffix += alphabet[bytes[i] % alphabet.length];
      }
    } else {
      for (let i = 0; i < 6; i++) {
        suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
      }
    }
    return `DIMATULAC-2026-${suffix}`;
  }

  /**
   * Solve a single pool (e.g., all Adults or all Kids) using
   * Constraint Satisfaction with Backtracking + Minimum Remaining Values (MRV)
   * + Hall-style family feasibility pruning.
   *
   * Returns a map: { [giverId]: recipientId }
   */
  function solvePool(pool, rng) {
    const n = pool.length;
    if (n < 2) {
      throw new Error('Pool must have at least 2 participants.');
    }

    // Count family sizes to check feasibility upfront
    const familyCounts = Object.create(null);
    for (let i = 0; i < n; i++) {
      const fam = pool[i].family;
      familyCounts[fam] = (familyCounts[fam] || 0) + 1;
    }
    for (const fam in familyCounts) {
      if (familyCounts[fam] > n - familyCounts[fam]) {
        throw new Error(
          `Impossible constraints: family "${fam}" has ${familyCounts[fam]} of ${n} members (more than half the pool).`
        );
      }
    }

    // Pre-shuffle participant order so tie-breaks are randomized
    const givers = shuffle(pool, rng);
    const recipients = shuffle(pool, rng);

    // Precompute valid recipient indices for each giver (different family & different id)
    const allowed = givers.map((g) => {
      const opts = [];
      for (let r = 0; r < n; r++) {
        if (recipients[r].id !== g.id && recipients[r].family !== g.family) {
          opts.push(r);
        }
      }
      return opts;
    });

    const assignedGiver = new Int32Array(n).fill(-1);
    const usedRecipient = new Uint8Array(n);
    const remainingGiversByFamily = Object.assign(Object.create(null), familyCounts);
    const remainingRecipientsByFamily = Object.assign(Object.create(null), familyCounts);

    // Track remaining unassigned count
    let backtracks = 0;
    const MAX_BACKTRACKS = 100000;

    function isFeasible(unassignedCount) {
      // For every family F, the number of remaining givers in F cannot exceed
      // the number of remaining recipients NOT in F (and vice versa).
      for (const fam in remainingGiversByFamily) {
        const gRem = remainingGiversByFamily[fam];
        const rOther = unassignedCount - remainingRecipientsByFamily[fam];
        if (gRem > rOther) return false;

        const rRem = remainingRecipientsByFamily[fam];
        const gOther = unassignedCount - remainingGiversByFamily[fam];
        if (rRem > gOther) return false;
      }
      return true;
    }

    function backtrack(assignedCount) {
      if (assignedCount === n) {
        return true;
      }
      if (backtracks > MAX_BACKTRACKS) {
        return false;
      }

      // MRV heuristic: choose the unassigned giver with the fewest currently available recipients.
      // Tie-break by preferring givers from the largest remaining family.
      let bestGiver = -1;
      let bestCount = Infinity;
      let bestFamSize = -1;

      for (let g = 0; g < n; g++) {
        if (assignedGiver[g] !== -1) continue;
        const opts = allowed[g];
        let avail = 0;
        for (let k = 0; k < opts.length; k++) {
          if (!usedRecipient[opts[k]]) avail++;
        }
        if (avail === 0) return false; // Dead end

        const famSize = remainingGiversByFamily[givers[g].family];
        if (avail < bestCount || (avail === bestCount && famSize > bestFamSize)) {
          bestCount = avail;
          bestFamSize = famSize;
          bestGiver = g;
        }
      }

      // Gather available recipients for bestGiver and shuffle them
      const candidates = [];
      const opts = allowed[bestGiver];
      for (let k = 0; k < opts.length; k++) {
        const r = opts[k];
        if (!usedRecipient[r]) {
          candidates.push(r);
        }
      }

      // Shuffle candidates deterministically using PRNG
      const randomizedCandidates = shuffle(candidates, rng);
      const giverFam = givers[bestGiver].family;
      const nextUnassigned = n - assignedCount - 1;

      for (let i = 0; i < randomizedCandidates.length; i++) {
        const r = randomizedCandidates[i];
        const recFam = recipients[r].family;

        // Place assignment
        assignedGiver[bestGiver] = r;
        usedRecipient[r] = 1;
        remainingGiversByFamily[giverFam]--;
        remainingRecipientsByFamily[recFam]--;

        if (isFeasible(nextUnassigned) && backtrack(assignedCount + 1)) {
          return true;
        }

        // Undo assignment
        assignedGiver[bestGiver] = -1;
        usedRecipient[r] = 0;
        remainingGiversByFamily[giverFam]++;
        remainingRecipientsByFamily[recFam]++;
        backtracks++;
      }

      return false;
    }

    const solved = backtrack(0);
    if (!solved) {
      throw new Error('Backtracking solver could not find a valid pairing.');
    }

    const mapping = Object.create(null);
    for (let g = 0; g < n; g++) {
      mapping[givers[g].id] = recipients[assignedGiver[g]].id;
    }
    return mapping;
  }

  /**
   * Validate a full pairing table against all 4 strict Bunutan rules.
   */
  function validatePairings(data, pairings) {
    const errors = [];

    ['Adults', 'Kids'].forEach((group) => {
      const pool = data.BY_GROUP[group];
      const receivedCounts = Object.create(null);
      pool.forEach((p) => {
        receivedCounts[p.id] = 0;
      });

      pool.forEach((giver) => {
        const recipientId = pairings[giver.id];
        const recipient = data.getById(recipientId);

        if (!recipient) {
          errors.push(`Missing valid recipient for ${giver.name} (${giver.family}).`);
          return;
        }
        if (recipient.group !== giver.group) {
          errors.push(`Group violation: ${giver.name} (${giver.group}) -> ${recipient.name} (${recipient.group}).`);
        }
        if (recipient.id === giver.id) {
          errors.push(`Self-draw violation: ${giver.name} drew themselves.`);
        }
        if (recipient.family === giver.family) {
          errors.push(`Same-family violation: ${giver.name} -> ${recipient.name} (${giver.family}).`);
        }
        if (receivedCounts[recipient.id] !== undefined) {
          receivedCounts[recipient.id]++;
        }
      });

      pool.forEach((p) => {
        if (receivedCounts[p.id] !== 1) {
          errors.push(
            `Bijection violation in ${group}: ${p.name} received ${receivedCounts[p.id]} gifts instead of 1.`
          );
        }
      });
    });

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Generate verified pairings for both Adults and Kids pools using a seed.
   * Includes retry loop safeguard in the ultra-rare case a single branch budget hits limit.
   */
  function generateAllPairings(data, seed) {
    const effectiveSeed = seed || DEFAULT_SEED;
    const maxAttempts = 20;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const attemptSeed = attempt === 0 ? effectiveSeed : `${effectiveSeed}#${attempt}`;
      const adultsRng = createPRNG(`${attemptSeed}::ADULTS`);
      const kidsRng = createPRNG(`${attemptSeed}::KIDS`);

      try {
        const adultsMap = solvePool(data.BY_GROUP.Adults, adultsRng);
        const kidsMap = solvePool(data.BY_GROUP.Kids, kidsRng);
        const pairings = Object.assign({}, adultsMap, kidsMap);
        const check = validatePairings(data, pairings);
        if (check.valid) {
          return {
            seed: effectiveSeed,
            pairings,
            validation: check
          };
        }
      } catch (err) {
        if (attempt === maxAttempts - 1) {
          throw err;
        }
      }
    }

    throw new Error('Unable to generate valid pairings after maximum retries.');
  }

  const BunutanAlgorithm = {
    DEFAULT_SEED,
    createPRNG,
    generateRandomSeed,
    solvePool,
    validatePairings,
    generateAllPairings
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = BunutanAlgorithm;
  } else {
    global.BunutanAlgorithm = BunutanAlgorithm;
  }
})(typeof window !== 'undefined' ? window : globalThis);
