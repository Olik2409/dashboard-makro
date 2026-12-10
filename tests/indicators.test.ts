// Testy kluczowych obliczen. Uruchomienie: npm test (Node 22.18+, bez dodatkowych bibliotek).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateYoYChangePP,
  calculateMiseryIndex,
  calculatePearsonCorrelation,
  getPreviousYearMonthLabel,
} from '../src/calc/indicators.ts';

test('zmiana r/r w punktach procentowych: 5% -> 6% to +1 pp (przyklad z instrukcji)', () => {
  assert.equal(calculateYoYChangePP(6, 5), 1);
});

test('zmiana r/r: inflacja PL 2026-10 (3,7%) minus 2025-10 (2,8%) = +0,9 pp', () => {
  assert.equal(calculateYoYChangePP(3.7, 2.8), 0.9);
});

test('zmiana r/r: brak danych w ktorymkolwiek okresie daje brak wyniku, a nie zero', () => {
  assert.equal(calculateYoYChangePP(null, 2.8), null);
  assert.equal(calculateYoYChangePP(3.7, null), null);
});

test('ten sam miesiac poprzedniego roku: 2026-10 -> 2025-10', () => {
  assert.equal(getPreviousYearMonthLabel('2026-10'), '2025-10');
  assert.equal(getPreviousYearMonthLabel('2024-01'), '2023-01');
  assert.equal(getPreviousYearMonthLabel('2024'), null);
});

test('wskaznik nedzy: 3,7% + 3,6% = 7,3 pkt', () => {
  assert.equal(calculateMiseryIndex(3.7, 3.6), 7.3);
  assert.equal(calculateMiseryIndex(null, 3.6), null);
});

test('korelacja Pearsona: idealna zaleznosc ujemna daje r = -1', () => {
  const r = calculatePearsonCorrelation([{ x: 1, y: 6 }, { x: 2, y: 4 }, { x: 3, y: 2 }]);
  assert.equal(r.r, -1);
  assert.equal(r.sign, 'negative');
});

test('korelacja Pearsona: reczny przyklad (1,2),(2,4),(3,5),(4,4),(5,5) daje r = 0,7746', () => {
  const r = calculatePearsonCorrelation([
    { x: 1, y: 2 }, { x: 2, y: 4 }, { x: 3, y: 5 }, { x: 4, y: 4 }, { x: 5, y: 5 },
  ]);
  // licznik = 6, mianownik = sqrt(10 * 6) = 7,746, r = 0,7746
  assert.ok(Math.abs((r.r ?? 0) - 0.7746) < 0.0001);
  assert.equal(r.n, 5);
});

test('korelacja Pearsona: mniej niz 2 obserwacje lub stala seria daja brak wyniku', () => {
  assert.equal(calculatePearsonCorrelation([{ x: 1, y: 2 }]).r, null);
  assert.equal(calculatePearsonCorrelation([{ x: 1, y: 2 }, { x: 1, y: 3 }]).r, null);
});
