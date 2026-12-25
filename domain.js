// Pure logic: no DOM, no Node. All times are real (1.0x) song milliseconds.
(function (root) {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const num = (v, d) => (v === '' || !Number.isFinite(+v) ? d : +v);

  /** Song time of an input event, given the last (mediaMs, sampledAt) reading of the player. */
  function songTime({ mediaMs, sampledAt, eventAt, rate, paused }) {
    return Math.max(0, Math.round(paused ? mediaMs : mediaMs + (eventAt - sampledAt) * rate));
  }
  /** Playfield placement inside a w x h view, leaving a margin for circles on the edge. */
  function fit(w, h) {
    const scale = Math.min(w / 640, h / 480);
    return { scale, ox: (w - 512 * scale) / 2, oy: (h - 384 * scale) / 2 };
  }
  function toOsu(x, y, f) {
    return { x: clamp(Math.round((x - f.ox) / f.scale), 0, 512), y: clamp(Math.round((y - f.oy) / f.scale), 0, 384) };
  }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const pathLength = p => p.slice(1).reduce((s, q, i) => s + dist(p[i], q), 0);

  // Ramer-Douglas-Peucker
  function simplify(p, tol = 4) {
    if (p.length < 3) return p;
    const a = p[0], b = p[p.length - 1], len = dist(a, b);
    let max = 0, at = 0;
    for (let i = 1; i < p.length - 1; i++) {
      const d = len ? Math.abs((b.x - a.x) * (a.y - p[i].y) - (a.x - p[i].x) * (b.y - a.y)) / len : dist(a, p[i]);
      if (d > max) { max = d; at = i; }
    }
    return max > tol ? [...simplify(p.slice(0, at + 1), tol).slice(0, -1), ...simplify(p.slice(at), tol)] : [a, b];
  }
  /** Turn one press (points) and its song-time span into a circle or slider. */
  function makeObject(points, start, end) {
    const head = points[0], duration = end - start;
    const moved = Math.max(...points.map(p => dist(head, p)));
    if (duration <= 0 || (moved < 12 && duration < 250)) return { type: 'circle', x: head.x, y: head.y, time: start };
    let path = simplify(points);
    if (moved < 12) path = [head, { x: head.x + (head.x > 462 ? -50 : 50), y: head.y }];
    return { type: 'slider', x: head.x, y: head.y, time: start, end, path };
  }
  const endOf = o => o.end ?? o.time;
  const overlaps = (list, o) => list.some(p => o.time <= endOf(p) && endOf(o) >= p.time);

  const SM = 1.4;
  /** Velocity and length that make osu! play the slider for the recorded duration. */
  function sliderTiming(o, beat) {
    const duration = o.end - o.time, drawn = Math.max(1, pathLength(o.path));
    const sv = clamp(drawn * beat / (100 * SM * duration), 0.1, 10);
    return { sv, length: duration * SM * 100 * sv / beat };
  }
  function hitObject(o, beat = 500) {
    const head = `${o.x},${o.y},${Math.round(o.time)}`;
    if (o.type === 'circle') return `${head},1,0,0:0:0:0:`;
    const rest = o.path.slice(1);
    // A repeated Bezier point is a sharp corner, so the drawn polyline is kept.
    const curve = rest.flatMap((p, i) => (i < rest.length - 1 ? [p, p] : [p])).map(p => `${p.x}:${p.y}`).join('|');
    return `${head},2,0,B|${curve},1,${+sliderTiming(o, beat).length.toFixed(4)}`;
  }
  const clean = s => String(s ?? '').replace(/[\r\n]+/g, ' ').trim();
  const safeName = s => clean(s).replace(/[<>:"/\\|?*]/g, '_') || 'untitled';
  const osuName = m => safeName(`${m.artist || 'Unknown'} - ${m.title || 'Untitled'} (${m.creator || 'Unknown'}) [${m.version || 'Normal'}]`) + '.osu';

  function serialize(m, objects, audioFile) {
    const beat = 60000 / clamp(num(m.bpm, 120), 1, 1000), offset = Math.round(num(m.offset, 0));
    const sorted = [...objects].sort((a, b) => a.time - b.time);
    const diff = k => clamp(num(m[k], 5), 0, 10);
    const timing = [`${offset},${beat},4,2,0,70,1,0`, ...sorted.filter(o => o.type === 'slider')
      .map(o => `${Math.round(o.time)},${-100 / sliderTiming(o, beat).sv},4,2,0,70,0,0`)];
    return ['osu file format v14', '', '[General]', `AudioFilename: ${audioFile}`, 'AudioLeadIn: 0', 'PreviewTime: -1',
      'Countdown: 0', 'SampleSet: Soft', 'Mode: 0', '', '[Metadata]',
      `Title:${clean(m.title) || 'Untitled'}`, `Artist:${clean(m.artist) || 'Unknown'}`,
      `Creator:${clean(m.creator) || 'Unknown'}`, `Version:${clean(m.version) || 'Normal'}`, '', '[Difficulty]',
      `HPDrainRate:${diff('hp')}`, `CircleSize:${diff('cs')}`, `OverallDifficulty:${diff('od')}`, `ApproachRate:${diff('ar')}`,
      `SliderMultiplier:${SM}`, 'SliderTickRate:1', '', '[TimingPoints]', ...timing, '', '[HitObjects]',
      ...sorted.map(o => hitObject(o, beat)), ''].join('\r\n');
  }
  const api = { songTime, fit, toOsu, simplify, pathLength, makeObject, overlaps, endOf, sliderTiming, hitObject, serialize, safeName, osuName };
  if (typeof module !== 'undefined') module.exports = api; else root.D = api;
})(this);
