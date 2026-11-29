'use strict';

const { solve, shape, screen, amplification } = TowerModel;
const get = (id) => document.getElementById(id);
const round = (n, digits = 2) => n.toFixed(digits);

const reference = {
  height: 87.6, baseD: 6, topD: 3.87, baseT: 27, topT: 19,
  modulus: 210, density: 8500, topMass: 350,
  minRPM: 6.9, maxRPM: 12.1, blades: 3, margin: 10, damping: 1,
};
const presets = {
  reference,
  crossing: { ...reference, height: 80, baseT: 33, topT: 23 },
  short: { ...reference, height: 65 },
};
const groups = {
  'Tower geometry': [
    ['height', 'Height (m)', 10, 300], ['baseD', 'Base OD (m)', 0.5, 20],
    ['topD', 'Top OD (m)', 0.5, 20], ['baseT', 'Base wall (mm)', 3, 250],
    ['topT', 'Top wall (mm)', 3, 250],
  ],
  'Material and mass': [
    ['modulus', 'Elastic modulus (GPa)', 10, 400],
    ['density', 'Effective density (kg/m³)', 1000, 15000],
    ['topMass', 'Rotor–nacelle mass (t)', 0, 3000],
    ['damping', 'Modal damping (%)', 0.1, 20],
  ],
  'Rotor and screening': [
    ['minRPM', 'Min. speed (rpm)', 0, 100], ['maxRPM', 'Max. speed (rpm)', 0.1, 100],
    ['blades', 'Blade count', 2, 6, 1], ['margin', 'Frequency margin (%)', 0, 40],
  ],
};
const fields = Object.values(groups).flat();
const colors = { tower: '#132f3a', rotor: '#087b73', blade: '#a85316' };
let state;

for (const [title, inputs] of Object.entries(groups)) {
  const fieldset = document.createElement('fieldset');
  fieldset.innerHTML = '<legend>' + title + '</legend>' + inputs.map(([key, label, min, max, step = 'any']) =>
    '<label for="' + key + '">' + label + '<input type="number" id="' + key +
    '" min="' + min + '" max="' + max + '" step="' + step + '" required></label>'
  ).join('');
  get('inputs').append(fieldset);
}

function svg(width, height, label, content) {
  return '<svg role="img" aria-label="' + label + '" viewBox="0 0 ' + width + ' ' + height +
    '" xmlns="http://www.w3.org/2000/svg">' + content + '</svg>';
}

function line(x1, y1, x2, y2, color, width = 1, dash = '') {
  return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
    '" stroke="' + color + '" stroke-width="' + width + '" stroke-dasharray="' + dash + '" />';
}

function label(x, y, value, anchor = 'middle') {
  return '<text x="' + x + '" y="' + y + '" text-anchor="' + anchor +
    '" fill="#4b646e" font-size="15">' + value + '</text>';
}

function drawCampbell(p, frequency, rows, speed) {
  const width = 680;
  const height = 325;
  const left = 70;
  const right = 652;
  const top = 35;
  const bottom = 267;
  const tolerance = p.margin / 100;
  const maxHz = 1.10 * Math.max(frequency * (1 + tolerance), p.blades * p.maxRPM / 60);
  const x = (rpm) => left + (rpm - p.minRPM) / (p.maxRPM - p.minRPM) * (right - left);
  const y = (hz) => bottom - hz / maxHz * (bottom - top);
  const upperY = y(frequency * (1 + tolerance));
  const lowerY = y(frequency * (1 - tolerance));
  let plot = '<rect x="' + left + '" y="' + upperY + '" width="' + (right - left) +
    '" height="' + (lowerY - upperY) + '" fill="#e2efed"/>';
  for (let i = 0; i <= 5; i++) {
    const hz = maxHz * i / 5;
    const rpm = p.minRPM + (p.maxRPM - p.minRPM) * i / 5;
    plot += line(left, y(hz), right, y(hz), '#d7e3e5');
    plot += label(left - 9, y(hz) + 5, round(hz, maxHz < 0.2 ? 3 : 2), 'end');
    plot += label(x(rpm), bottom + 23, round(rpm, p.maxRPM - p.minRPM < 0.5 ? 3 : 1));
  }
  plot += line(left, top, left, bottom, '#9eb3b7');
  plot += line(left, bottom, right, bottom, '#9eb3b7');
  plot += line(left, y(frequency), right, y(frequency), colors.tower, 2, '7 4');
  plot += line(x(speed), top, x(speed), bottom, '#768d94', 1.5, '3 4');
  for (const row of rows) {
    const color = row.order === 1 ? colors.rotor : colors.blade;
    const orderHz = (rpm) => row.order * rpm / 60;
    plot += line(left, y(orderHz(p.minRPM)), right, y(orderHz(p.maxRPM)), color, 3);
    if (row.inRange) {
      plot += '<circle cx="' + x(row.crossing) + '" cy="' + y(frequency) +
        '" r="6" fill="#fff" stroke="' + color + '" stroke-width="3"/>';
    }
    plot += '<circle cx="' + x(speed) + '" cy="' + y(orderHz(speed)) + '" r="4" fill="' + color + '"/>';
  }
  plot += label(left, 22, 'Frequency (Hz)', 'start');
  plot += label((left + right) / 2, 318, 'Rotor speed (rpm)');
  get('campbell').innerHTML = svg(width, height, 'Campbell diagram of tower, 1P and blade-passing frequencies. Crossings are listed in the table.', plot);
}

function drawMode(p) {
  const points = Array.from({ length: 31 }, (_, i) => {
    const fraction = i / 30;
    return [67 + 183 * shape(fraction), 169 - 135 * fraction].join(',');
  }).join(' ');
  const axes = line(67, 34, 67, 169, '#91a8ad', 1, '4 4') +
    line(67, 169, 250, 169, '#91a8ad') +
    label(57, 39, p.height + ' m', 'end') + label(57, 174, '0 m', 'end') +
    label(67, 192, '0') + label(250, 192, '1') + label(158, 216, 'Relative deflection');
  get('mode').innerHTML = svg(320, 224, 'Assumed first mode shape from fixed base to unit tip deflection',
    axes + '<polyline points="' + points + '" fill="none" stroke="' + colors.rotor + '" stroke-width="3"/>');
}

function renderSpeed() {
  if (!state) return;
  const { p, result, rows } = state;
  const speed = Number(get('speed').value);
  get('speed-value').textContent = round(speed, 3).replace(/0+$/, '').replace(/\.$/, '') + ' rpm';
  get('inspection').textContent = rows.map(({ order }) => {
    const hz = order * speed / 60;
    return order + 'P: ' + round(hz, 3) + ' Hz · ' +
      round(amplification(hz, result.frequency, p.damping), 2) + '× static displacement';
  }).join('  |  ');
  drawCampbell(p, result.frequency, rows, speed);
}

function render() {
  const p = Object.fromEntries(fields.map(([key]) => [key, get(key).valueAsNumber]));
  const invalid = fields.find(([key]) => !get(key).validity.valid);
  let error = invalid ? 'Enter a valid value for ' + invalid[1] + ' within ' + invalid[2] + '–' + invalid[3] + '.' : '';
  if (!error && p.minRPM >= p.maxRPM) error = 'Maximum rotor speed must exceed minimum rotor speed.';
  if (!error && (2 * p.baseT >= 1000 * p.baseD || 2 * p.topT >= 1000 * p.topD)) {
    error = 'The inside diameter must be positive at both ends of the tower.';
  }
  get('error').hidden = !error;
  get('error').textContent = error;
  get('download').disabled = Boolean(error);
  get('speed').disabled = Boolean(error);
  for (const element of get('metrics').closest('.results').children) element.hidden = Boolean(error);
  if (error) {
    state = null;
    return;
  }

  const result = solve(p);
  const rows = [1, p.blades].map((order) => screen(result.frequency, order, p));
  const nearest = Math.min(...rows.map((row) => row.clearance));
  get('metrics').innerHTML = [
    ['First bending frequency', round(result.frequency, 3) + ' Hz'],
    ['Estimated tower mass', round(result.towerMass / 1000, 1) + ' t'],
    ['Closest separation', round(nearest, 1) + '%'],
  ].map(([name, value]) => '<div class="metric"><span>' + name + '</span><strong>' + value + '</strong></div>').join('');
  get('crossings').innerHTML = rows.map(({ order, crossing, inRange, band, clearance }) =>
    '<tr><th scope="row">' + order + 'P</th><td class="' + (inRange ? 'flag' : '') + '">' +
    round(crossing) + ' rpm' + (inRange ? ' · in range' : ' · outside range') +
    '</td><td>' + (band ? band.map((rpm) => round(rpm)).join('–') + ' rpm' : 'None') +
    '</td><td>' + round(clearance, 1) + '%</td></tr>').join('');
  get('legend').innerHTML = [
    ['First bending mode', colors.tower], ['1P rotor rotation', colors.rotor],
    [p.blades + 'P blade passing', colors.blade],
  ].map(([name, color]) => '<span style="--line:' + color + '">' + name + '</span>').join('');
  get('sensitivity').innerHTML = '<table><thead><tr><th>Top mass</th><th>First frequency</th></tr></thead><tbody>' +
    [0.8, 1, 1.2].map((factor) => {
      const topMass = p.topMass * factor;
      const f = solve({ ...p, topMass }).frequency;
      const caption = { 0.8: '−20%', 1: 'Current', 1.2: '+20%' }[factor];
      return '<tr><th scope="row">' + caption + ' · ' + round(topMass, 1) + ' t</th><td>' + round(f, 3) + ' Hz</td></tr>';
    }).join('') + '</tbody></table>';
  drawMode(p);

  const slider = get('speed');
  const previous = state ? Number(slider.value) : (p.minRPM + p.maxRPM) / 2;
  slider.min = p.minRPM;
  slider.max = p.maxRPM;
  slider.step = (p.maxRPM - p.minRPM) / 200;
  slider.value = Math.min(p.maxRPM, Math.max(p.minRPM, previous));
  state = { p, result, rows };
  renderSpeed();
}

function download() {
  if (!state) return;
  const { p, result, rows } = state;
  const header = ['rpm', 'tower_hz', 'rotor_1p_hz', 'blade_passing_order', 'blade_passing_hz',
    'rotor_1p_amplification', 'blade_passing_amplification', 'frequency_margin_percent',
    'rotor_1p_within_margin', 'blade_passing_within_margin'];
  const data = [header.join(',')];
  for (let i = 0; i <= 200; i++) {
    const rpm = p.minRPM + (p.maxRPM - p.minRPM) * i / 200;
    const [rotor, blade] = rows.map(({ order }) => order * rpm / 60);
    const within = (hz) => Math.abs(hz / result.frequency - 1) <= p.margin / 100 + 1e-12;
    data.push([rpm, result.frequency, rotor, p.blades, blade,
      amplification(rotor, result.frequency, p.damping),
      amplification(blade, result.frequency, p.damping), p.margin,
      within(rotor), within(blade)].join(','));
  }
  const url = URL.createObjectURL(new Blob([data.join('\r\n') + '\r\n'], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'tower-campbell-sweep.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function loadPreset() {
  const preset = presets[get('preset').value];
  if (!preset) return;
  for (const [key] of fields) get(key).value = preset[key];
  state = null;
  render();
}

get('preset').addEventListener('change', loadPreset);
get('inputs').addEventListener('input', () => {
  get('preset').value = 'custom';
  render();
});
get('inputs').addEventListener('submit', (event) => event.preventDefault());
get('speed').addEventListener('input', renderSpeed);
get('download').addEventListener('click', download);
loadPreset();
