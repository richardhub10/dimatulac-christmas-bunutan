/**
 * Verification & Stress-Test Suite for the Dimatulac Bunutan Solver
 * Run with: node test_algorithm.js
 */
const assert = require('assert');
const Data = require('./data.js');
const Algo = require('./algorithm.js');

console.log('--- Dimatulac Bunutan Algorithm Verification ---');

// 1. Verify exact participant counts and names
assert.strictEqual(Data.BY_GROUP.Adults.length, 27, 'Expected exactly 27 Adults');
assert.strictEqual(Data.BY_GROUP.Kids.length, 9, 'Expected exactly 9 Kids');
assert.strictEqual(Data.ALL.length, 36, 'Expected 36 total participants');

// Verify specific family counts
assert.strictEqual(Data.getParticipantsForFamily('Adults', 'Dimatulac-Tongol').length, 1);
assert.strictEqual(Data.getParticipantsForFamily('Adults', 'Dimatulac-Valencia').length, 5);
assert.strictEqual(Data.getParticipantsForFamily('Adults', 'Dimatulac-Bacani').length, 5);
assert.strictEqual(Data.getParticipantsForFamily('Adults', 'Dimatulac-Punsalan').length, 7);
assert.strictEqual(Data.getParticipantsForFamily('Adults', 'Dimatulac-Magat').length, 2);
assert.strictEqual(Data.getParticipantsForFamily('Adults', 'Dimatulac-Nunag').length, 4);
assert.strictEqual(Data.getParticipantsForFamily('Adults', 'Dimatulac-Dayrit').length, 3);

assert.strictEqual(Data.getParticipantsForFamily('Kids', 'Dimatulac-Valencia').length, 4);
assert.strictEqual(Data.getParticipantsForFamily('Kids', 'Dimatulac-Bacani').length, 1);
assert.strictEqual(Data.getParticipantsForFamily('Kids', 'Dimatulac-Punsalan').length, 2);
assert.strictEqual(Data.getParticipantsForFamily('Kids', 'Dimatulac-Dayrit').length, 2);

console.log('[PASS] Exact participant database verified (27 Adults, 9 Kids, 36 total).');

// 2. Verify determinism with DEFAULT_SEED
const runA = Algo.generateAllPairings(Data, Algo.DEFAULT_SEED);
const runB = Algo.generateAllPairings(Data, Algo.DEFAULT_SEED);
assert.deepStrictEqual(runA.pairings, runB.pairings, 'Same seed must produce identical pairings');
assert.strictEqual(runA.validation.valid, true, 'Default seed pairings must be valid');
console.log('[PASS] Determinism verified for default seed:', Algo.DEFAULT_SEED);

// 3. Stress-test 1,000 distinct random seeds
const ITERATIONS = 1000;
const start = Date.now();
const seenSignatures = new Set();

for (let i = 0; i < ITERATIONS; i++) {
  const seed = `TEST-SEED-${i}-${Math.random().toString(36).slice(2, 8)}`;
  const res = Algo.generateAllPairings(Data, seed);
  const check = Algo.validatePairings(Data, res.pairings);

  assert.strictEqual(check.valid, true, `Seed ${seed} failed validation: ${check.errors.join('; ')}`);

  // Double-check every single pair explicitly
  for (const giver of Data.ALL) {
    const rec = Data.getById(res.pairings[giver.id]);
    assert(rec, 'Recipient must exist');
    assert.strictEqual(rec.group, giver.group, 'Strict group separation failed');
    assert.notStrictEqual(rec.id, giver.id, 'Self-draw detected');
    assert.notStrictEqual(rec.family, giver.family, 'Same-family match detected');
  }

  seenSignatures.add(JSON.stringify(res.pairings));
}

const elapsedMs = Date.now() - start;
console.log(`[PASS] ${ITERATIONS}/${ITERATIONS} random seeds solved with 0 deadlocks and 0 constraint violations in ${elapsedMs}ms.`);
console.log(`[PASS] Generated ${seenSignatures.size} unique valid pairing configurations.`);
