const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const fs = require('fs/promises');
const path = require('path');
const { execFile } = require('child_process');
const { serialize, osuName } = require('./domain');
const { buildOsz } = require('./osz');
const ffmpeg = /** @type {any} */ (require('ffmpeg-static')).replace('app.asar', 'app.asar.unpacked');

let audio; // { data, name } of the loaded song, exactly as it will be exported

ipcMain.handle('load', async () => {
  const pick = await dialog.showOpenDialog({ properties: ['openFile'], filters: [{ name: 'Audio', extensions: ['mp3', 'm4a', 'wav', 'ogg'] }] });
  if (pick.canceled) return null;
  const file = pick.filePaths[0];
  let ext = path.extname(file).toLowerCase(), source = file;
  if (ext !== '.mp3' && ext !== '.ogg') { // osu! only plays mp3/ogg
    ext = '.mp3';
    source = path.join(app.getPath('temp'), `osu-rec-${process.pid}.mp3`);
    await new Promise((/** @type {(v?: any) => void} */ ok, no) => execFile(ffmpeg, ['-y', '-i', file, '-vn', '-b:a', '192k', source], { maxBuffer: 1 << 26 }, e => (e ? no(e) : ok())));
  }
  audio = { data: await fs.readFile(source), name: 'audio' + ext };
  if (source !== file) await fs.rm(source, { force: true });
  return { title: path.basename(file, path.extname(file)), data: audio.data, mime: ext === '.ogg' ? 'audio/ogg' : 'audio/mpeg' };
});

ipcMain.handle('save', async (_e, kind, meta, objects) => {
  if (!audio) return null;
  const ext = kind === 'osu' ? 'osu' : 'osz';
  const pick = await dialog.showSaveDialog({ defaultPath: osuName(meta).replace(/osu$/, ext), filters: [{ name: ext, extensions: [ext] }] });
  if (pick.canceled) return null;
  await fs.writeFile(pick.filePath, ext === 'osu' ? serialize(meta, objects, audio.name) : buildOsz(meta, objects, audio.data, audio.name));
  return pick.filePath;
});

app.whenReady().then(() => {
  const win = new BrowserWindow({ width: 1280, height: 820, minWidth: 860, minHeight: 600, backgroundColor: '#17121f', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js') } });
  win.removeMenu();
  win.loadFile('index.html');
});
app.on('window-all-closed', () => app.quit());
