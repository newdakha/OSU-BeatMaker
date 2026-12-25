const { zipSync, strToU8 } = require('fflate');
const { serialize, osuName } = require('./domain');
function buildOsz(meta, objects, audio, audioName) {
  return zipSync({ [osuName(meta)]: strToU8(serialize(meta, objects, audioName)), [audioName]: new Uint8Array(audio) }, { level: 0 });
}
module.exports = { buildOsz };
