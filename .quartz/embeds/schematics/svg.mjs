// Static export of the symbol library already used by the Circuits simulation demos.
// Pin the same 0.3.1 symbol module imported by the existing SchematicView.
const { getSymbol, groundSymbol } = await import(
  new URL('./chunk-7WPA47FS.js', import.meta.resolve('@spice-ts/ui')).href,
);

const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
}[c]));
const attributes = (attrs) => Object.entries(attrs).map(([key, value]) => ` ${key}="${esc(value)}"`).join('');
const empty = (tag, attrs) => `<${tag}${attributes(attrs)}/>`;
const group = (markup, attrs) => `<g${attributes(attrs)}>${markup}</g>`;
const precision = (v) => Math.round(v * 1000) / 1000;
const ink = '#20374c';
const accent = '#18527a';

export function sheet(id, title, width, height, draw) {
  const items = [];
  const push = (element) => items.push(element);
  const line = (x1, y1, x2, y2, attrs = {}) => push(empty('line', { x1, y1, x2, y2, ...attrs }));
  const polyline = (points) => push(empty('polyline', { points: points.map((p) => p.join(',')).join(' ') }));
  const text = (value, x, y, anchor = 'middle', options = {}) => {
    push(`<text${attributes({ x, y, 'text-anchor': anchor, stroke: 'none', fill: ink, 'font-size': 14, 'font-family': 'system-ui,sans-serif', ...options })}>${esc(value)}</text>`);
  };
  const label = (value, x, y, anchor = 'middle') => text(value, x, y, anchor);
  const note = (value, x, y, anchor = 'middle') => text(value, x, y, anchor, { fill: accent, 'font-size': 13 });
  const node = (x, y) => push(empty('circle', { cx: x, cy: y, r: 3.4, fill: ink }));
  const port = (x, y) => push(empty('circle', { cx: x, cy: y, r: 3.5, fill: '#f8fafc', stroke: ink }));
  const showSymbol = (symbol, transform) => {
    const parts = symbol.elements.map(({ tag, attrs }) => empty(tag, attrs)).join('');
    push(group(parts, { transform }));
  };
  const ground = (x, y) => {
    const g = groundSymbol();
    showSymbol(g, `translate(${x - g.pins[0].dx} ${y})`);
  };
  const part = (type, x1, y1, x2, y2, value, labelOptions = {}) => {
    const vertical = type === 'V' || type === 'AC' || type === 'I';
    const symbol = getSymbol(type === 'AC' ? 'V' : type, type === 'AC' ? 'AC' : value, !vertical);
    const [from, to] = symbol.pins;
    const length = Math.hypot(x2 - x1, y2 - y1);
    const span = Math.hypot(to.dx - from.dx, to.dy - from.dy);
    if (length < span) throw new Error(`${id}: ${type} span ${length} < ${span}`);
    const vector = [(x2 - x1) / length, (y2 - y1) / length];
    const move = (distance) => [precision(x1 + vector[0] * distance), precision(y1 + vector[1] * distance)];
    const lead = (length - span) / 2;
    const [sx, sy] = move(lead);
    const [ex, ey] = move(lead + span);
    line(x1, y1, sx, sy);
    line(ex, ey, x2, y2);
    const angle = precision(Math.atan2(vector[1], vector[0]) * 180 / Math.PI - (vertical ? 90 : 0));
    showSymbol(symbol, `translate(${sx} ${sy}) rotate(${angle}) translate(${-from.dx} ${-from.dy})`);
    if (value) {
      const sideways = Math.abs(vector[1]) > Math.abs(vector[0]);
      label(
        value,
        labelOptions.x ?? ((x1 + x2) / 2 + (sideways ? 24 : 0)),
        labelOptions.y ?? ((y1 + y2) / 2 + (sideways ? 5 : -16)),
        labelOptions.anchor ?? (sideways ? 'start' : 'middle'),
      );
    }
  };
  const arrow = (x1, y1, x2, y2) => {
    const a = Math.atan2(y2 - y1, x2 - x1);
    line(x1, y1, x2, y2, { stroke: accent });
    const wing = (off) => [precision(x2 - 6 * Math.cos(a + off)), precision(y2 - 6 * Math.sin(a + off))];
    push(empty('polyline', { points: [wing(0.5), [x2, y2], wing(-0.5)].map((p) => p.join(',')).join(' '), stroke: accent }));
  };
  const mesh = (x, y, name) => {
    push(empty('path', { d: `M${x - 15},${y} A15,15 0 1,1 ${x},${y + 15} l5,-5 m-5,5 6,4`, stroke: accent }));
    note(name, x + 1, y + 4);
  };
  const switchOpen = (x1, x2, y) => {
    const middle = (x1 + x2) / 2;
    line(x1, y, middle - 14, y);
    line(middle + 14, y, x2, y);
    line(middle - 14, y, middle + 10, y - 10);
    port(middle - 14, y);
    port(middle + 14, y);
  };
  const block = (x1, y1, x2, y2, value) => {
    push(empty('rect', { x: x1, y: y1, width: x2 - x1, height: y2 - y1, rx: 4, fill: '#edf3fa' }));
    if (value) label(value, (x1 + x2) / 2, (y1 + y2) / 2 + 5);
  };
  draw({ line, polyline, label, note, node, port, ground, part, arrow, mesh, switchOpen, block });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-labelledby="title" style="color:${ink}">
  <title id="title">${esc(title)}</title>
  <rect width="${width}" height="${height}" rx="8" fill="#f8fafc" />
  <g stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none">
    ${items.join('\n    ')}
  </g>
</svg>
`;
}
