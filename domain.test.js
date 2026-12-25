const test = require('node:test'), assert = require('node:assert');
const D = require('./domain');
const { buildOsz } = require('./osz');
const { unzipSync, strFromU8 } = require('fflate');

test('event time maps to 1.0x song time at every speed', () => {
  for (const rate of [0.1, 0.5, 1, 1.5, 2])
    assert.equal(D.songTime({ mediaMs: 10000, sampledAt: 500, eventAt: 700, rate, paused: false }), 10000 + 200 * rate);
});
test('pause freezes time and seek rebases it', () => {
  assert.equal(D.songTime({ mediaMs: 4000, sampledAt: 0, eventAt: 9999, rate: 2, paused: true }), 4000);
  assert.equal(D.songTime({ mediaMs: 60000, sampledAt: 100, eventAt: 110, rate: 0.5, paused: false }), 60005);
});
test('coordinates scale with letterboxing and clamp', () => {
  const f = D.fit(1280, 480);
  assert.deepEqual(D.toOsu(640, 240, f), { x: 256, y: 192 });
  assert.deepEqual(D.toOsu(0, 999, f), { x: 0, y: 384 });
});
test('circle and slider formatting', () => {
  assert.equal(D.hitObject({ type: 'circle', x: 1, y: 2, time: 3 }), '1,2,3,1,0,0:0:0:0:');
  const s = D.makeObject([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }], 1000, 2000);
  assert.equal(D.hitObject(s), '0,0,1000,2,0,B|100:0|100:0|100:100,1,200');
});
test('slider keeps its recorded duration, including clamped velocity', () => {
  for (const end of [20, 800, 20000]) {
    const s = { time: 0, end, path: [{ x: 0, y: 0 }, { x: 200, y: 0 }] }, { sv, length } = D.sliderTiming(s, 500);
    assert.ok(Math.abs(length / (140 * sv) * 500 - end) < 1e-6);
  }
});
test('tap is a circle, still hold is a short slider', () => {
  const p = [{ x: 500, y: 9 }];
  assert.equal(D.makeObject(p, 0, 90).type, 'circle');
  assert.deepEqual(D.makeObject(p, 0, 600).path[1], { x: 450, y: 9 });
});
test('osz holds the .osu and the audio', () => {
  const z = unzipSync(buildOsz({ title: 'a/b' }, [{ type: 'circle', x: 1, y: 2, time: 3 }], [1, 2], 'audio.mp3'));
  assert.equal(z['audio.mp3'].length, 2);
  const osu = Object.keys(z).find(n => n.endsWith('.osu'));
  assert.ok(!osu.includes('/'));
  assert.match(strFromU8(z[osu]), /AudioFilename: audio.mp3[\s\S]*\[HitObjects\]\r\n1,2,3,1/);
});
