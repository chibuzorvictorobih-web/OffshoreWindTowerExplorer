'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { section, solve, screen, shape, amplification } = require('./model.js');

const uniform = {
  height: 80, baseD: 5, topD: 5, baseT: 30, topT: 30,
  density: 7850, modulus: 210, topMass: 0, minRPM: 6, maxRPM: 12, margin: 10,
};

test('uniform beam agrees with analytical Rayleigh integrals and exact first frequency', () => {
  const { area, inertia } = section(5, 0.03);
  const mass = uniform.density * area * uniform.height;
  const ei = uniform.modulus * 1e9 * inertia;
  const stiffness = 3 * ei / uniform.height ** 3;
  const modalMass = 33 / 140 * mass;
  const expected = Math.sqrt(stiffness / modalMass) / (2 * Math.PI);
  const exact = 1.8751040687 ** 2 / (2 * Math.PI * uniform.height ** 2) *
    Math.sqrt(ei / (uniform.density * area));
  const actual = solve(uniform);
  assert.ok(Math.abs(actual.towerMass / mass - 1) < 1e-12);
  assert.ok(Math.abs(actual.frequency / expected - 1) < 2e-5);
  assert.ok(actual.frequency > exact && actual.frequency / exact < 1.02);
  assert.equal(shape(0), 0);
  assert.equal(shape(1), 1);
});

test('tip mass lowers frequency and tapered integration converges', () => {
  const tapered = { ...uniform, topD: 3, topT: 20, topMass: 350 };
  const coarse = solve(tapered);
  assert.ok(Math.abs(coarse.frequency / solve(tapered, 480).frequency - 1) < 2e-5);
  assert.ok(coarse.frequency < solve({ ...tapered, topMass: 280 }).frequency);
});

test('crossing, clipped margin and no-overlap cases use continuous rotor speed', () => {
  const crossing = screen(0.4, 3, uniform);
  assert.equal(crossing.crossing, 8);
  assert.equal(crossing.inRange, true);
  assert.equal(crossing.clearance, 0);
  assert.deepEqual(crossing.band, [7.2, 8.8]);
  assert.equal(screen(0.4, 1, uniform).band, null);
  const clipped = screen(0.29, 3, uniform);
  assert.equal(clipped.inRange, false);
  assert.equal(clipped.band[0], uniform.minRPM);
  assert.ok(clipped.band[1] < uniform.maxRPM);
  assert.equal(screen(0.4, 3, { ...uniform, minRPM: 8, margin: 0 }).inRange, true);
});

test('harmonic response equals unity at zero speed and 1/(2 damping ratio) at resonance', () => {
  assert.equal(amplification(0, 0.4, 1), 1);
  assert.equal(amplification(0.4, 0.4, 1), 50);
});
