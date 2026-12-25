<div align="center">

# 🎵 OSU-BeatMaker

**Tap along to a song and get an osu! standard beatmap.**

[![Release](https://img.shields.io/github/v/release/newdakha/OSU-BeatMaker?include_prereleases&color=ff66ab)](https://github.com/newdakha/OSU-BeatMaker/releases)
![Platform](https://img.shields.io/badge/platform-Windows-66d9ff)
[![License](https://img.shields.io/github/license/newdakha/OSU-BeatMaker?color=a99dbb)](LICENSE)

[**Download**](https://github.com/newdakha/OSU-BeatMaker/releases) · [Controls](#-controls) · [Build](#-build-from-source)

<img src="docs/main.png" alt="OSU-BeatMaker main window" width="800">

</div>

## ✨ Features

- 🎧 Load **MP3, M4A, WAV or OGG**
- 🐢 Change playback speed from **0.1x to 2.0x**
- ⭕ Click to place circles, drag or hold to record sliders
- ⏱️ Scrub the timeline to inspect placed objects
- ⚙️ Edit metadata, BPM, offset, CS, AR, OD and HP
- 📦 Export to **.osz** or **.osu**

## 🚀 Quick start

1. Download the `.exe` from [Releases](https://github.com/newdakha/OSU-BeatMaker/releases) and run it.
2. Click **Open audio**.
3. Press **Space** and record along to the music.
4. Click **Export .osz** and open the file with osu!.

> The app is unsigned, so Windows SmartScreen may show a warning.

## 🎮 Controls

| Action | Input |
|---|---|
| Play / pause | `Space` |
| Hit circle | Click, `Z` or `X` |
| Slider | Drag or hold |
| Seek 1 second | `←` `→` |
| Undo | `Ctrl` + `Z` |
| Delete object | Pause, click the object, `Delete` |

## 🛠 Build from source

Requires Windows and Node.js 22 or newer.

```powershell
git clone https://github.com/newdakha/OSU-BeatMaker.git
cd OSU-BeatMaker
.\build.ps1
```

The executable appears in the `release` folder.

## ⚠️ Known limitations

- Sliders are made of straight segments.
- Objects cannot overlap in time.
- Approach circles in the editor don't reflect the AR setting.
- M4A and WAV are converted to MP3 on export.

## 📄 License

[GPL-3.0](LICENSE). The app bundles FFmpeg, which has its own license terms.

---

<sub>Unofficial fan project, not affiliated with osu! or ppy Pty Ltd.</sub>
