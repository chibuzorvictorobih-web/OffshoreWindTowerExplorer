(function (root) {
  'use strict';

  function section(diameter, thickness) {
    const inner = diameter - 2 * thickness;
    return {
      area: Math.PI * (diameter ** 2 - inner ** 2) / 4,
      inertia: Math.PI * (diameter ** 4 - inner ** 4) / 64,
    };
  }

  function shape(x) {
    return x * x * (3 - x) / 2;
  }

  function solve(p, slices = 240) {
    const dx = p.height / slices;
    let stiffness = 0;
    let modalMass = p.topMass * 1000;
    let towerMass = 0;
    for (let i = 0; i < slices; i++) {
      const x = (i + 0.5) / slices;
      const diameter = p.baseD + (p.topD - p.baseD) * x;
      const thickness = (p.baseT + (p.topT - p.baseT) * x) / 1000;
      const { area, inertia } = section(diameter, thickness);
      const mass = p.density * area * dx;
      const curvature = 3 * (1 - x) / p.height ** 2;
      stiffness += p.modulus * 1e9 * inertia * curvature ** 2 * dx;
      modalMass += mass * shape(x) ** 2;
      towerMass += mass;
    }
    return { frequency: Math.sqrt(stiffness / modalMass) / (2 * Math.PI), stiffness, modalMass, towerMass };
  }

  function screen(frequency, order, p) {
    const crossing = 60 * frequency / order;
    const tolerance = p.margin / 100;
    const low = Math.max(p.minRPM, crossing * (1 - tolerance));
    const high = Math.min(p.maxRPM, crossing * (1 + tolerance));
    const nearest = Math.min(Math.max(crossing, p.minRPM), p.maxRPM);
    return {
      order, crossing,
      inRange: crossing >= p.minRPM && crossing <= p.maxRPM,
      band: low <= high ? [low, high] : null,
      clearance: 100 * Math.abs(nearest / crossing - 1),
    };
  }

  function amplification(excitation, frequency, dampingPercent) {
    const ratio = excitation / frequency;
    return 1 / Math.hypot(1 - ratio ** 2, 2 * dampingPercent / 100 * ratio);
  }

  const model = { section, shape, solve, screen, amplification };
  if (typeof module === 'object') module.exports = model;
  else root.TowerModel = model;
})(globalThis);
