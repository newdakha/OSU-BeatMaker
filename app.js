/* global D, desk */
const $ = id => document.getElementById(id);
const audio = new Audio(), field = $('field'), line = $('timeline');
let objects = [], press = null, selected = null, cursor = { x: 256, y: 192 }, trail = [], loaded = false;
let sample = { mediaMs: 0, sampledAt: 0 };
const meta = { title: '', artist: '', creator: '', version: 'Normal', bpm: 120, offset: 0, cs: 4, ar: 8, od: 7, hp: 5 };

for (const k of Object.keys(meta)) {
  const label = document.createElement('label'), input = document.createElement('input');
  input.id = 'm-' + k; input.value = meta[k];
  if (typeof meta[k] === 'number') { input.type = 'number'; input.step = k === 'offset' ? 1 : 0.1; }
  input.oninput = () => { meta[k] = input.value; };
  label.append(k.length < 4 ? k.toUpperCase() : k[0].toUpperCase() + k.slice(1), input);
  $('drawer').append(label);
}
const say = t => { $('msg').textContent = t; };
const fmt = ms => `${Math.floor(ms / 60000)}:${((ms % 60000) / 1000).toFixed(3).padStart(6, '0')}`;
const now = (eventAt = performance.now()) => D.songTime({ ...sample, eventAt, rate: audio.playbackRate, paused: audio.paused });
const read = () => { sample = { mediaMs: audio.currentTime * 1000, sampledAt: performance.now() }; };
const duration = () => (audio.duration || 0) * 1000;
function seek(ms) { finish(); audio.currentTime = Math.min(Math.max(ms, 0), duration()) / 1000; read(); }
function toggle() { if (!loaded) return; if (audio.paused) audio.play(); else { finish(); audio.pause(); } }
audio.onplay = audio.onpause = () => { read(); $('play').textContent = audio.paused ? 'Play' : 'Pause'; };
audio.onended = () => finish();

function begin(point, at) {
  if (!loaded || press) return;
  if (audio.paused) { // inspect mode
    selected = objects.find(o => Math.abs(o.time - now()) < 600 && Math.hypot(o.x - point.x, o.y - point.y) < 40) || null;
    return say(selected ? `Selected ${selected.type} at ${fmt(selected.time)}` : 'Press Space to play, then tap to record.');
  }
  read();
  press = { points: [point], start: now(at) };
}
function finish(at) {
  if (!press) return;
  const o = D.makeObject(press.points, press.start, now(at));
  press = null;
  if (D.overlaps(objects, o)) return say('Not added: it overlaps an object. Delete that one first.');
  objects.push(o);
  say(`${objects.length} objects`);
}
function move(e) {
  const r = field.getBoundingClientRect();
  cursor = D.toOsu(e.clientX - r.left, e.clientY - r.top, D.fit(r.width, r.height));
  trail.push({ ...cursor, at: performance.now() });
  if (press) press.points.push(cursor);
}
field.onpointerdown = e => { if (e.button) return; field.setPointerCapture(e.pointerId); move(e); begin(cursor, e.timeStamp); };
field.onpointermove = move;
field.onpointerup = field.onpointercancel = e => finish(e.timeStamp);
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
  if (e.code === 'Space') { e.preventDefault(); toggle(); }
  else if ((e.code === 'KeyZ' || e.code === 'KeyX') && e.ctrlKey) $('undo').click();
  else if ((e.code === 'KeyZ' || e.code === 'KeyX') && !e.repeat) begin(cursor, e.timeStamp);
  else if (e.code === 'Delete') $('del').click();
  else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { e.preventDefault(); seek(now() + (e.code === 'ArrowLeft' ? -1000 : 1000)); }
});
addEventListener('keyup', e => { if (e.code === 'KeyZ' || e.code === 'KeyX') finish(e.timeStamp); });

$('play').onclick = e => { e.target.blur(); toggle(); };
$('rate').oninput = e => { read(); audio.playbackRate = audio.defaultPlaybackRate = +e.target.value; $('rateText').textContent = (+e.target.value).toFixed(2) + 'x'; };
$('undo').onclick = () => { objects.pop(); selected = null; say(`${objects.length} objects`); };
$('del').onclick = () => { objects = objects.filter(o => o !== selected); selected = null; say(`${objects.length} objects`); };
let armed = 0;
$('clear').onclick = () => {
  if (Date.now() - armed > 3000) { armed = Date.now(); return say('Click "Clear all" again to delete every object.'); }
  objects = []; selected = null; armed = 0; say('All objects cleared.');
};
$('toggle').onclick = () => $('drawer').classList.toggle('open');
$('load').onclick = async () => {
  if (objects.length) return say('Export your work, then use "Clear all" before opening another song.');
  say('Loading audio…');
  try {
    const f = await desk.load();
    if (!f) return say('No file chosen.');
    audio.pause(); URL.revokeObjectURL(audio.src);
    audio.src = URL.createObjectURL(new Blob([f.data], { type: f.mime }));
    audio.playbackRate = audio.defaultPlaybackRate = +$('rate').value;
    meta.title = $('m-title').value = f.title;
    loaded = true; read(); say('Ready. Space plays; click, drag, Z or X records.');
  } catch { say('Could not decode that file. Try another copy or format.'); }
};
for (const kind of ['osu', 'osz']) $(kind).onclick = async () => {
  if (!loaded || !objects.length) return say('Open audio and record at least one object first.');
  try { const p = await desk.save(kind, meta, objects); if (p) say('Saved ' + p); } catch (e) { say('Could not save: ' + e.message); }
};
let scrub = false;
const scrubTo = e => seek(e.offsetX / line.clientWidth * duration());
line.onpointerdown = e => { scrub = true; line.setPointerCapture(e.pointerId); scrubTo(e); };
line.onpointermove = e => { if (scrub) scrubTo(e); };
line.onpointerup = () => { scrub = false; };

function context(c) {
  const d = devicePixelRatio, w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
  return [g, w, h];
}
function stroke(g, pts, width, color) {
  g.beginPath(); pts.forEach(p => g.lineTo(p.x, p.y)); g.lineWidth = width; g.strokeStyle = color; g.lineCap = g.lineJoin = 'round'; g.stroke();
}
function ring(g, p, r, color, width = 3) { g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.lineWidth = width; g.strokeStyle = color; g.stroke(); }

function draw() {
  if (!audio.paused) read();
  const t = now(), [g, w, h] = context(field), f = D.fit(w, h), r = 54.4 - 4.48 * Math.min(10, Math.max(0, +meta.cs || 0));
  g.save(); g.translate(f.ox, f.oy); g.scale(f.scale, f.scale);
  g.fillStyle = '#0006'; g.fillRect(0, 0, 512, 384);
  for (let x = 0; x <= 512; x += 64) stroke(g, [{ x, y: 0 }, { x, y: 384 }], .5, '#ffffff10');
  for (let y = 0; y <= 384; y += 64) stroke(g, [{ x: 0, y }, { x: 512, y }], .5, '#ffffff10');
  const preempt = 800;
  for (let i = objects.length - 1; i >= 0; i--) {
    const o = objects[i];
    if (t < o.time - preempt || t > D.endOf(o) + 500) continue;
    g.globalAlpha = t > D.endOf(o) ? 1 - (t - D.endOf(o)) / 500 : 1;
    const color = o === selected ? '#66d9ff' : '#ff66ab';
    if (o.path) { stroke(g, o.path, r * 2, '#ffffffcc'); stroke(g, o.path, r * 2 - 5, '#3d2458'); }
    g.beginPath(); g.arc(o.x, o.y, r - 2, 0, 7); g.fillStyle = color; g.fill(); ring(g, o, r - 2, '#fff');
    g.fillStyle = '#fff'; g.font = `700 ${r * .8}px "Segoe UI"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, o.x, o.y);
    if (t < o.time) ring(g, o, r * (1 + 2 * (o.time - t) / preempt), color);
    else if (t - o.time < 300) ring(g, o, r * (1 + (t - o.time) / 300), '#ffffff66'); // ripple
  }
  g.globalAlpha = 1;
  if (press) { stroke(g, press.points, r * 2, '#66d9ff33'); stroke(g, press.points, 4, '#66d9ff'); ring(g, cursor, r, '#66d9ff'); }
  trail = trail.filter(p => performance.now() - p.at < 140);
  if (trail.length > 1) stroke(g, trail, 5, '#ffffff44');
  g.restore();
  g.fillStyle = '#f4eefb'; g.font = '700 26px "Segoe UI"'; g.textAlign = 'left'; g.fillText(objects.filter(o => o.time <= t).length + 'x', 8, h - 20);

  const [l, lw, lh] = context(line), total = duration(), X = ms => ms / total * lw;
  l.fillStyle = '#0005'; l.fillRect(0, 0, lw, lh);
  if (total) {
    const beat = 60000 / Math.min(1000, Math.max(1, +meta.bpm || 120));
    let step = beat * 4; while (X(step) < 8) step *= 2;
    for (let b = (+meta.offset || 0) % step; b < total; b += step) { l.fillStyle = '#ffffff30'; l.fillRect(X(b), 0, 1, 10); }
    l.fillStyle = '#a99dbb'; l.font = '11px "Segoe UI"';
    const every = [5, 10, 30, 60, 120, 300].find(s => X(s * 1000) > 60) || 600;
    for (let s = 0; s * 1000 < total; s += every) l.fillText(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, X(s * 1000) + 2, lh - 3);
    for (const o of objects) { l.fillStyle = o === selected ? '#66d9ff' : '#ff66ab'; l.fillRect(X(o.time), 14, Math.max(2, X(D.endOf(o) - o.time)), 14); }
    l.fillStyle = '#fff'; l.fillRect(X(t) - 1, 0, 2, lh);
  }
  $('time').textContent = `${fmt(t)} / ${fmt(total)}`;
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
