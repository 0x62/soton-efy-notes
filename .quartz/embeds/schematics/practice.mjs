import { sheet } from './svg.mjs';

const series = ({ part, line, ground }, {
  parts, source = 'V', sourceLabel = '', y = 44, bottom = 136, left = 86, width = 244, gnd = true,
}) => {
  const right = left + width;
  const dx = width / parts.length;
  parts.forEach(([type, value], i) => part(type, left + i * dx, y, left + (i + 1) * dx, y, value));
  if (source) part(source, left, y, left, bottom, sourceLabel, { x: left - 22, anchor: 'end' });
  else line(left, y, left, bottom);
  line(right, y, right, bottom);
  line(right, bottom, left, bottom);
  if (gnd) ground(left, bottom);
};

const tap = ({ line, node, port, note }, x, y, out, name, dy = 0) => {
  node(x, y);
  line(x, y, out, y);
  port(out, y);
  note(name, out + 11, y + 5 + dy, 'start');
};

const current = ({ arrow, note }, x1, y1, x2, y2, value) => {
  arrow(x1, y1, x2, y2);
  note(value, (x1 + x2) / 2, (y1 + y2) / 2 - 8);
};

const sourceDivider = (d, { sourceLabel, rLeft, rDown, rDownLabel, cLabel, capacitor = false, switched = false, out = '' }) => {
  const { part, line, node, note, ground, switchOpen } = d;
  const x = 72, y = 44, bottom = 133, mid = 192, right = 327;
  part('V', x, y, x, bottom, sourceLabel, { x: x - 22, anchor: 'end' });
  part('R', x, y, mid, y, rLeft);
  part(rDown || 'R', mid, y, mid, bottom, rDownLabel, { x: mid - 17, anchor: 'end' });
  line(x, bottom, mid, bottom);
  node(mid, y);
  node(mid, bottom);
  ground(mid, bottom);
  if (switched) {
    switchOpen(mid, right, y);
    note('Closes at t = 0', (mid + right) / 2, y - 21);
  } else {
    line(mid, y, right, y);
  }
  if (capacitor) {
    part('C', right, y, right, bottom, cLabel, { x: right + 13 });
    line(mid, bottom, right, bottom);
  } else {
    tap(d, right, y, right + 12, out);
    tap(d, mid, bottom, right + 12, 'Ground');
  }
};

const acOutput = (d, type, value, r, title, output) => {
  const { part, line, ground, note, label } = d;
  label(title, 182, 24);
  part('AC', 71, 63, 71, 150, 'V in', { x: 48, anchor: 'end' });
  part('R', 71, 63, 232, 63, r);
  part(type, 232, 63, 232, 150, value, { x: 211, anchor: 'end' });
  line(71, 150, 232, 150);
  ground(71, 150);
  tap(d, 232, 63, 276, output);
  tap(d, 232, 150, 276, '−');
  note('+', 287, 83, 'start');
};

const rlc = (d, labels, output = false) => {
  const { part, line, ground, node, port, note } = d;
  const y = 48, bottom = 142, left = 88, middle = 197, right = 303;
  part('AC', left, y, left, bottom, labels[0], { x: 66, anchor: 'end' });
  part('R', left, y, middle, y, labels[1]);
  part('L', middle, y, right, y, labels[2]);
  part('C', right, y, right, bottom, labels[3], { x: 327 });
  line(left, bottom, right, bottom);
  ground(left, bottom);
  if (output) {
    for (const [x, label] of [[middle, '+'], [right, '−']]) {
      // The inductor lies between the two high-side nodes. Mark V_L from
      // its current-entry node (left) to its current-exit node (right).
      node(x, y);
      line(x, y, x, y + 36);
      port(x, y + 36);
      note(label, x, y + 53);
    }
    note('Vₗ', (middle + right) / 2, y + 47);
  }
};

const threeNodal = (d, { leftPart, leftRail, rightPart, rightRail, downPart, nodeLabel }) => {
  const { part, label, node, ground } = d;
  part(leftPart[0], 87, 57, 208, 57, leftPart[1]);
  part(rightPart[0], 208, 57, 329, 57, rightPart[1]);
  part(downPart[0], 208, 57, 208, 131, downPart[1]);
  node(87, 57);
  node(208, 57);
  node(329, 57);
  label(leftRail, 72, 28);
  label(rightRail, 341, 28);
  label(nodeLabel, 208, 28);
  ground(208, 131);
};

const closedLC = (d, { source, sourceLabel, l, c, noteText }) => {
  const { part, line, note } = d;
  const x1 = 86, x2 = 273, y1 = 42, y2 = 126;
  part('L', x1, y1, x2, y1, l);
  part('C', x2, y1, x2, y2, c, { x: 295 });
  line(x1, y2, x2, y2);
  if (source) part('AC', x1, y1, x1, y2, sourceLabel, { x: 64, anchor: 'end' });
  else line(x1, y1, x1, y2);
  if (noteText) note(noteText, 182, 160);
};

const definitions = [];
const add = (...args) => definitions.push(args);

add('C01', 'Node v driven by the 12 V and 6 V rails through separate resistors, with a third resistor to ground', 416, 153, (d) => {
  threeNodal(d, { leftPart: ['R', '2 Ω'], leftRail: '+12 V', rightPart: ['R', '3 Ω'], rightRail: '+6 V', downPart: ['R', '6 Ω'], nodeLabel: 'v' });
});

add('C02', 'Two loops sharing the central 2 ohm resistor, both reference mesh currents clockwise', 410, 170, ({ part, line, node, mesh }) => {
  part('V', 65, 47, 65, 137, '10 V', { x: 43, anchor: 'end' });
  part('R', 65, 47, 195, 47, '4 Ω');
  part('R', 195, 47, 195, 137, '2 Ω', { x: 210 });
  part('R', 195, 47, 329, 47, '6 Ω');
  part('V', 329, 47, 329, 137, '4 V', { x: 351 });
  line(65, 137, 329, 137);
  node(195, 47); node(195, 137);
  mesh(121, 93, 'i₁'); mesh(281, 93, 'i₂');
});

add('C03', '12 V source, 4 and 8 ohm resistors, and optional 4 ohm load across the A-to-ground port', 418, 169, ({ part, line, node, port, ground, note }) => {
  part('V', 70, 47, 70, 134, '12 V', { x: 49, anchor: 'end' });
  part('R', 70, 47, 201, 47, '4 Ω');
  part('R', 201, 47, 201, 134, '8 Ω', { x: 176, anchor: 'end' });
  line(70, 134, 201, 134);
  node(201, 47); node(201, 134); ground(201, 134);
  line(201, 47, 268, 47); line(201, 134, 268, 134);
  port(268, 47); port(268, 134);
  note('A', 268, 32);
  for (const y of [47, 134]) line(272, y, 326, y, { 'stroke-dasharray': '4 5' });
  part('R', 326, 47, 326, 134, 'Rₗ = 4 Ω', { x: 340 });
  note('Optional load', 326, 155);
});

add('C04', 'Precharged capacitor switched onto a 12 volt resistive divider at time zero', 430, 179, (d) => {
  sourceDivider(d, { sourceLabel: '12 V', rLeft: '6 kΩ', rDownLabel: '3 kΩ', cLabel: '100 µF', capacitor: true, switched: true });
  d.note('v꜀(0⁻) = 1 V', 330, 161);
  d.note('+', 339, 68, 'start');
});

add('C05a', 'Source connected: 12 volt drive in series with a 4 ohm resistor and 0.2 henry coil', 415, 199, (d) => {
  series(d, { parts: [['R', '4 Ω'], ['L', '0.2 H']], sourceLabel: '12 V', y: 65 });
  current(d, 116, 94, 174, 94, 'i(t)');
  d.note('Driven position · i(0⁻) = 1 A', 207, 176);
});
add('C05b', 'Source-free position: the same resistor and inductor form a closed loop', 415, 166, (d) => {
  series(d, { parts: [['R', '4 Ω'], ['L', '0.2 H']], source: null, y: 43, bottom: 116, gnd: false });
  current(d, 116, 83, 174, 83, 'i(t)');
  d.note('Source-free position · i(0⁻) = 1 A', 207, 144);
});

add('C06', 'Series RC repeatedly switched by the same two-step voltage source', 400, 177, ({ part, line, ground, note }) => {
  part('V', 85, 45, 85, 132, 'vₛ(t)', { x: 63, anchor: 'end' });
  part('R', 85, 45, 250, 45, 'R');
  part('C', 250, 45, 250, 132, 'C', { x: 272 });
  line(85, 132, 250, 132); ground(85, 132);
  note('v꜀', 282, 73);
  note('0 → 8 V at 0; 8 → 2 V at 1 ms', 207, 160);
});

add('C07', 'Sinusoidal voltage source driving four ohms and three millihenries in series', 415, 166, (d) => {
  series(d, { parts: [['R', '4 Ω'], ['L', '3 mH']], source: 'AC', sourceLabel: 'v(t)', y: 45 });
  current(d, 114, 92, 170, 92, 'i(t)');
});

add('C08a', 'Series RC with a one kilohm resistor and one microfarad capacitor; output across the capacitor', 360, 172, (d) => {
  acOutput(d, 'C', '1 µF', '1 kΩ', 'RC: capacitor output', 'V out');
});
add('C08b', 'Series RL with a one kilohm resistor and one henry coil; output across the coil', 360, 172, (d) => {
  acOutput(d, 'L', '1 H', '1 kΩ', 'RL: inductor output', 'V out');
});

add('C09', 'AC source feeding parallel resistor and inductor, with optional correction capacitor on a separate parallel branch', 420, 170, ({ part, line, node, ground, switchOpen, note }) => {
  const y = 46, bottom = 133;
  part('AC', 85, y, 85, bottom, '', {});
  note('12∠0° V', 80, 153);
  part('R', 155, y, 155, bottom, '6 Ω', { x: 172 });
  part('L', 235, y, 235, bottom, 'j8 Ω', { x: 252 });
  part('C', 348, y, 348, bottom, 'C ?', { x: 362 });
  line(85, y, 235, y);
  switchOpen(235, 348, y);
  note('Correction branch', 332, 21);
  line(85, bottom, 348, bottom);
  for (const x of [155, 235]) { node(x, y); node(x, bottom); }
  ground(155, bottom);
});

add('C10', 'Thévenin source and its given series impedance connected to an unknown series resistor-inductor load', 428, 172, ({ part, line, block, note, ground }) => {
  part('AC', 77, 56, 77, 132, '', {});
  note('8∠0° V', 72, 151);
  line(77, 56, 107, 56);
  block(107, 41, 214, 71, '5 − j10 Ω');
  part('R', 214, 56, 300, 56, 'Rₗ ?');
  part('L', 300, 56, 392, 56, 'L ?');
  line(392, 56, 392, 132);
  line(77, 132, 392, 132);
  note('Zth', 160, 33);
  ground(77, 132);
});

add('C11', 'Series RLC resonance circuit with a 20 V RMS source', 412, 170, d => rlc(d, ['20 V', '10 Ω', '20 mH', '50 µF']));

add('C12', 'Parallel tank with three separate resistor, inductor and capacitor branches across a 10 V RMS source', 421, 171, ({ part, line, node, ground }) => {
  const y = 44, b = 134, left = 78;
  part('AC', left, y, left, b, '10 V', { x: 56, anchor: 'end' });
  part('R', 165, y, 165, b, '2 kΩ', { x: 181 });
  part('L', 251, y, 251, b, '0.1 H', { x: 270 });
  part('C', 337, y, 337, b, '10 µF', { x: 350 });
  line(left, y, 337, y); line(left, b, 337, b);
  for (const x of [165, 251]) { node(x, y); node(x, b); }
  ground(left, b);
});

add('C13a', 'Isolated closed inductor-capacitor loop with its specified initial charge and zero current', 416, 178, (d) => {
  closedLC(d, { l: '0.1 H', c: '10 µF', noteText: 'q(0) = 20 µC; i(0) = 0' });
  current(d, 120, 85, 177, 85, 'i(t)');
});
add('C13b', 'The same inductor-capacitor loop driven by the sinusoidal source at zero initial state', 416, 178, (d) => {
  closedLC(d, { source: true, sourceLabel: 'vₛ(t)', l: '0.1 H', c: '10 µF', noteText: 'Restart from zero state' });
  current(d, 120, 85, 177, 85, 'i(t)');
});

const seriesCoils = (d, y, aiding) => {
  const { part, line, note, node, port } = d;
  const x1 = 54, mid = 208, x2 = 363;
  part('L', x1, y, mid, y, '9 mH');
  if (aiding) part('L', mid, y, x2, y, '16 mH');
  else part('L', x2, y, mid, y, '16 mH');
  node(105, y - 11);
  node(aiding ? 260 : 312, y - 11);
  port(x1, y); port(x2, y);
  note(aiding ? 'Series: aiding' : 'Series: opposing', 209, y + 37);
  line(194, y - 49, 218, y - 49, { 'stroke-dasharray': '2 4' });
  note('M = 6 mH', 162, y - 45);
};
add('C14a', 'Series-aiding and series-opposing dot connections of the coupled 9 mH and 16 mH windings', 416, 238, (d) => {
  seriesCoils(d, 65, true);
  seriesCoils(d, 177, false);
});

add('C14b', 'Primary current enters the dot; secondary open with its voltage referenced dot to undotted terminal', 417, 173, ({ part, line, node, note, port, arrow }) => {
  part('L', 140, 48, 140, 137, 'L₁ = 9 mH', { x: 117, y: 132, anchor: 'end' });
  part('L', 264, 137, 264, 48, 'L₂ = 16 mH', { x: 292, y: 132 });
  node(150, 65); node(252, 65);
  for (const y of [48,137]) {
    line(89, y, 140, y); port(89, y);
    line(264, y, 318, y); port(318, y);
  }
  arrow(92, 24, 135, 24);
  note('i₁', 114, 17);
  line(173, 89, 232, 89, { 'stroke-dasharray': '3 4' });
  note('M = 6 mH', 202, 76);
  note('+', 329, 53, 'start');
  note('−', 329, 143, 'start');
  note('v₂', 342, 96);
});

add('C15', 'Separate driven and undriven RLC loops with the two reference currents both entering the marked coil dots', 462, 195, (d) => {
  const { part, line, node, note, arrow } = d;
  const y = 52, b = 147, xl = 62, a = 183, c = 285, xr = 405;
  part('AC', xl, y, xl, b, '', {});
  note('10∠0° V', 60, 169);
  part('R', xl, y, a, y, 'R₁  4 Ω');
  part('C', xl, b, a, b, 'C₁  100 µF', { y: 173 });
  part('L', a, y, a, b, 'L₁  10 mH', { x: a - 22, y: 115, anchor: 'end' });
  part('L', c, b, c, y, 'L₂  10 mH', { x: c + 23, y: 115 });
  part('R', c, y, xr, y, 'R₂  4 Ω');
  part('C', c, b, xr, b, 'C₂  100 µF', { y: 173 });
  line(xr, y, xr, b);
  node(a + 10, y + 20); node(c - 10, y + 20);
  line(207, 104, 259, 104, { 'stroke-dasharray': '3 4' });
  note('M = 2 mH', 233, 88);
  arrow(159, 67, 159, 91); note('I₁', 143, 83);
  arrow(311, 67, 311, 91); note('I₂', 328, 83);
});

add('C16', 'Balanced star source and star load with the three phase lines and the connected neutral shown explicitly', 440, 243, ({ part, line, node, note, block }) => {
  const n = 46, load = 394;
  for (const [phase, y] of [['A', 48], ['B', 102], ['C', 156]]) {
    part('AC', 166, y, n, y, 'V' + phase + 'N', { x: 103, y: y - 21 });
    line(166, y, 265, y);
    note(phase, 212, y - 11);
    block(265, y - 13, 376, y + 13, '20 + j15 Ω');
    line(376, y, load, y);
    if (y > 48) { node(n, y); node(load, y); }
  }
  line(n, 48, n, 204); line(load, 48, load, 204);
  line(n, 204, load, 204);
  note('N', n, 228); note('n', load, 228);
  note('Neutral conductor', 219, 223);
});

add('C17', 'Three 40 ohm resistors connected in a delta with line current entering A and branch current from A to B', 417, 225, (d) => {
  const { part, line, node, note, port } = d;
  const a = [208, 61], b = [87, 169], c = [327, 169];
  part('R', ...a, ...b, '40 Ω', { x: 116, y: 102 });
  part('R', ...b, ...c, '40 Ω', { x: 208, y: 193 });
  part('R', ...c, ...a, '40 Ω', { x: 299, y: 102 });
  line(208, 21, ...a); port(208, 21);
  line(45, 169, ...b); port(45, 169);
  line(...c, 370, 169); port(370, 169);
  for (const p of [a,b,c]) node(...p);
  note('A', 227, 48); note('B', 69, 193); note('C', 350, 193);
  current(d, 208, 29, 208, 51, ''); note('Iᴬ', 185, 45);
  d.arrow(185, 128, 151, 155); note('Iᴬᴮ', 185, 149);
});

add('C18', 'Forward diode in series with a 2 volt voltage source and one kilohm resistor', 416, 169, (d) => {
  series(d, { parts: [['R', '1 kΩ'], ['D', 'D']], sourceLabel: '2 V' });
  current(d, 240, 78, 290, 78, 'iᴅ');
  d.note('+   vᴅ   −', 270, 108);
});

add('C19', 'Variable DC input, feed resistor and grounded diode cathode', 418, 161, ({ part, line, ground, node, note, arrow }) => {
  part('V', 86, 42, 86, 131, 'Vₛ', { x: 65, anchor: 'end' });
  part('R', 86, 42, 259, 42, '1 kΩ');
  part('D', 259, 42, 259, 131, 'D', { x: 278 });
  line(86, 131, 259, 131); ground(86, 131);
  node(259, 42);
  note('+', 277, 61); note('−', 277, 115);
  arrow(229, 73, 229, 100); note('iᴅ', 215, 91);
  note('vᴅ', 314, 90);
});

add('C20a', 'Half-wave rectifier with one forward diode feeding the 100 ohm load', 420, 159, ({ part, line, ground, note }) => {
  part('AC', 115, 39, 115, 128, '10 V peak', { x: 92, anchor: 'end' });
  part('D', 115, 39, 303, 39, 'D');
  part('R', 303, 39, 303, 128, '100 Ω', { x: 321 });
  line(115, 128, 303, 128); ground(115, 128);
  note('+', 323, 57);
  note('−', 323, 122);
  note('v out', 366, 107);
});

add('C20b', 'Full-wave diode bridge with AC on the left and right bridge terminals and the load across its DC output', 444, 263, ({ part, line, node, note, port }) => {
  const p = [187, 39], n = [187, 211], a = [84, 125], b = [290, 125];
  part('D', ...a, ...p, 'D₁', { x: 112, y: 71 });
  part('D', ...b, ...p, 'D₂', { x: 263, y: 71 });
  part('D', ...n, ...a, 'D₃', { x: 112, y: 190 });
  part('D', ...n, ...b, 'D₄', { x: 264, y: 190 });
  line(...p, 382, 39);
  line(...n, 382, 211);
  part('R', 382, 39, 382, 211, '100 Ω', { x: 399, anchor: 'start' });
  line(49, 125, ...a); line(...b, 323, 125);
  port(49, 125); port(323, 125);
  for (const v of [p,n,a,b]) node(...v);
  note('a ~', 37, 108); note('b ~', 323, 108);
  note('+', 401, 60); note('−', 401, 199); note('v out', 409, 154);
  note('Apply 10 V peak AC between a and b', 187, 242);
});

add('C21a', 'A single unknown element with passive voltage polarity and the reference current entering its positive terminal', 410, 150, ({ line, block, arrow, note, port }) => {
  line(73, 78, 163, 78); port(73, 78);
  block(163, 57, 243, 99, '?');
  line(243, 78, 322, 78); port(322, 78);
  arrow(80, 50, 140, 50); note('i', 110, 40);
  note('+', 146, 112); note('v', 204, 122); note('−', 263, 112);
});

add('C21b', 'Ten volt source and feed resistor with shared-node resistor-inductor and resistor-capacitor branches', 442, 233, ({ part, line, node, ground, note }) => {
  const x = 68, a = 225, b = 346, y = 43, mid = 116, end = 198;
  part('V', x, y, x, end, '10 V', { x: 47, anchor: 'end' });
  part('R', x, y, a, y, '2 kΩ');
  line(a, y, b, y); note('A', a + 11, y - 16);
  part('R', a, y, a, mid, '4 kΩ', { x: a - 20, anchor: 'end' });
  part('L', a, mid, a, end, 'L', { x: a - 20, anchor: 'end' });
  part('R', b, y, b, mid, '1 kΩ');
  part('C', b, mid, b, end, 'C');
  line(x, end, b, end);
  node(a, y); node(a, end);
  ground(x, end);
});

add('C21c', 'Two initially charged series capacitors with a resistor switched across their outside terminals', 431, 178, ({ part, line, node, note, switchOpen }) => {
  const x1 = 59, mid = 210, x2 = 364, y = 50, b = 139;
  part('C', x1, y, mid, y, '6 µF');
  part('C', mid, y, x2, y, '3 µF');
  node(x1, y); node(mid, y); node(x2, y);
  line(x1, y, x1, b); line(x2, y, x2, b);
  part('R', x1, b, 238, b, '1 kΩ');
  switchOpen(238, x2, b); note('Closes at t = 0', 301, 161);
  note('Left', x1, 31); note('Right', x2, 31);
  note('+  8 V  −', 132, 80);
  note('+  (−2 V)  −', 287, 80);
});

add('C21d', 'A closed source-free LC loop with current entering the initially positive capacitor terminal', 410, 177, (d) => {
  closedLC(d, { l: '20 mH', c: '5 µF', noteText: 'v꜀(0) = 2 V; i(0) = 0.1 A' });
  current(d, 136, 78, 206, 78, 'i(t)');
  d.note('+', 295, 62); d.note('−', 295, 110);
});

add('C22a', 'Exponentially decaying voltage source driving the specified series resistor and capacitor', 423, 159, (d) => {
  series(d, { parts: [['R', '1 kΩ'], ['C', '2 µF']], sourceLabel: 'vₛ(t)', y: 41, bottom: 113 });
  d.note('vₛ(t) = 6e⁻²⁰⁰ᵗ V;  v꜀(0) = 0', 194, 140);
});

add('C22b', 'A prescribed left-to-right current through a series resistor, inductor and capacitor', 421, 131, (d) => {
  const { part, port, note } = d;
  const knots = [37, 149, 264, 383], labels = [['R', '4 Ω'], ['L', '10 mH'], ['C', '100 µF']];
  labels.forEach(([type, value], i) => part(type, knots[i], 72, knots[i + 1], 72, value));
  port(knots[0], 72); port(knots[3], 72);
  current(d, 37, 51, 68, 51, 'i(t)');
  note('v꜀(0) = 0', 321, 105);
});

add('C23a', 'Series RLC divider with the output voltage measured across the inductor', 423, 172, d => rlc(d, ['Vₛ', 'R', 'L', 'C'], true));
add('C23b', 'An AC node fed through inductor and capacitor from two phasor rails, with a resistor to ground', 418, 154, d => {
  threeNodal(d, { leftPart: ['L', 'j4 Ω'], leftRail: 'V₁ = 8∠0°', rightPart: ['C', '−j4 Ω'], rightRail: 'V₂ = 2∠90°', downPart: ['R', '4 Ω'], nodeLabel: 'V' });
  current(d, 121, 86, 174, 86, 'Iₗ');
});
add('C23c', 'Looking into the same circuit after shorting both sources, three impedance branches in parallel', 414, 154, ({ part, line, node, port, note, ground }) => {
  const y = 48, b = 123;
  line(71, y, 316, y); line(71, b, 316, b);
  port(71, y); port(71, b); note('Z in', 40, 90);
  part('L', 147, y, 147, b, 'j4 Ω', { x: 167 });
  part('R', 229, y, 229, b, '4 Ω', { x: 248 });
  part('C', 316, y, 316, b, '−j4 Ω', { x: 334 });
  for (const x of [147,229]) { node(x, y); node(x, b); }
  ground(71, b);
});

add('C24a', 'Input current enters the positive terminal of the parallel resistor-capacitor load', 408, 162, (d) => {
  const { part, line, node, port, note } = d;
  const y = 53, b = 126;
  line(70, y, 327, y); line(70, b, 327, b);
  port(70, y); port(70, b);
  note('+', 59, 55, 'end'); note('−', 59, 130, 'end'); note('v', 58, 95, 'end');
  current(d, 88, 37, 134, 37, 'i(t)');
  part('R', 175, y, 175, b, '4 Ω');
  part('C', 327, y, 327, b, '625 µF', { x: 345 });
  node(175, y); node(175, b);
});

add('C24b', 'Same input current at a separate two-terminal load whose absorbed complex power is given', 398, 158, (d) => {
  const { line, block, note, port } = d;
  line(75, 51, 261, 51); line(75, 119, 261, 119);
  port(75, 51); port(75, 119);
  current(d, 101, 34, 158, 34, 'I');
  note('+', 59, 55); note('−', 59, 123); note('V', 57, 89);
  block(184, 68, 338, 101, 'Different load');
  line(261, 51, 261, 68); line(261, 101, 261, 119);
  note('12 + j8 VA absorbed', 262, 143);
});

add('C25', 'Series resonance test circuit, with a 40 mH coil and unknown resistor, capacitor and source amplitude', 413, 172, d => rlc(d, ['Vₛ ?', 'R ?', '40 mH', 'C ?']));

add('C26', 'Balanced feeder shown per phase, with the optional correction capacitor across the load and not across the source', 459, 196, ({ part, line, block, note, node, switchOpen }) => {
  const y = 58, b = 150, x = 84, f = 116, a = 243, c = 387;
  part('AC', x, y, x, b, '', {});
  note('V phase', x - 27, 111, 'end');
  line(x, y, f, y); block(f, y - 14, a - 14, y + 14, '0.5 + j1.0 Ω'); line(a - 14, y, a, y);
  note('Feeder', 172, 31);
  block(a - 47, 93, a + 47, 117, '12 + j9 Ω');
  line(a, y, a, 93); line(a, 117, a, b);
  switchOpen(a, c, y);
  part('C', c, y, c, b, 'C ?', { x: 403 });
  note('Optional correction', 361, 31);
  line(x, b, c, b);
  node(a, y); node(a, b);
  note('One phase shown; lower conductor is neutral', 227, 177);
});

add('C27a', 'Unknown emf and internal resistance feeding an interchangeable 12 or 24 ohm load', 422, 168, (d) => {
  const { part, line, note, ground } = d;
  const y = 46, b = 133;
  part('V', 80, y, 80, b, 'E ?', { x: 58, anchor: 'end' });
  part('R', 80, y, 295, y, 'r ?');
  part('R', 295, y, 295, b, 'Rₗ', { x: 318 });
  line(80, b, 295, b); ground(80, b);
  note('+', 321, 65); note('−', 321, 117); note('vₗ', 356, 92);
  note('Test with 12 Ω or 24 Ω', 296, 151);
});

add('C27b', 'Node X supplied by the 10 volt rail, with resistors to ground and to unknown rail Y', 419, 159, d => {
  threeNodal(d, { leftPart: ['R', '10 Ω'], leftRail: '+10 V', rightPart: ['R', '20 Ω'], rightRail: 'Y ?', downPart: ['R', '35 Ω'], nodeLabel: 'X' });
  current(d, 111, 92, 168, 92, '0.30 A');
});

add('C28a', 'Capacitor initially at five volts connected through a resistor to a two volt supply at time zero', 432, 168, ({ part, line, note, ground, switchOpen, arrow }) => {
  const y = 48, b = 134;
  part('V', 78, y, 78, b, '2 V', { x: 56, anchor: 'end' });
  part('R', 78, y, 218, y, '1 kΩ');
  switchOpen(218, 336, y);
  note('Closes at t = 0', 276, 25);
  part('C', 336, y, 336, b, '10 µF', { x: 356 });
  line(78, b, 336, b); ground(78, b);
  note('v꜀(0⁻) = 5 V', 333, 152);
  arrow(308, 68, 308, 97); note('i꜀', 289, 89);
});

add('C28b', 'Current reference direction in the initially energised inductor when connected to the new Thévenin source', 429, 190, (d) => {
  series(d, { parts: [['R', '20 Ω'], ['L', '10 mH']], sourceLabel: '8 V', y: 58, gnd: false });
  current(d, 114, 98, 174, 98, 'iₗ(t)');
  d.note('Circuit for t > 0 · iₗ(0⁻) = 0.10 A', 214, 163);
  d.note('+', 240, 83); d.note('−', 304, 83); d.note('vₗ', 271, 83);
});

export const practiceSchematics = definitions.map(([id, alt, width, height, draw]) => ({
  id,
  alt,
  svg: sheet(id, alt, width, height, draw),
}));
