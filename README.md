<div align="center">

# OSU-BeatMaker

**A desktop beatmap recorder for osu! standard. Play a song, tap along, export a map.**

[![Release](https://img.shields.io/github/v/release/newdakha/OSU-BeatMaker?include_prereleases&color=ff66ab)](https://github.com/newdakha/OSU-BeatMaker/releases)
![Platform](https://img.shields.io/badge/platform-Windows-66d9ff)
![Electron](https://img.shields.io/badge/Electron-45-47848f)
![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-f7df1e)
[![License](https://img.shields.io/github/license/newdakha/OSU-BeatMaker?color=a99dbb)](LICENSE)

[Download](https://github.com/newdakha/OSU-BeatMaker/releases) · [Usage](#usage) · [How it works](#how-it-works) · [Development](#development)

<img src="docs/main.png" alt="OSU-BeatMaker main window" width="800">

</div>

## Contents

- [Features](#features)
- [Usage](#usage)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [How it works](#how-it-works)
- [Development](#development)
- [Known limitations](#known-limitations)
- [License](#license)

## Features

- Loads MP3, M4A, WAV and OGG audio
- Playback speed from 0.1x to 2.0x in 0.05 steps
- Records hit circles and sliders in real time
- Approach circles, hit ripples, cursor trail and object counter
- Timeline with beat ticks, time labels and placed objects
- Undo, delete selected and clear all
- Editable title, artist, creator, difficulty name, BPM, offset, CS, AR, OD and HP
- Exports a `.osz` package or a standalone `.osu` file

## Usage

1. Download the `.exe` from [Releases](https://github.com/newdakha/OSU-BeatMaker/releases) and run it. No installation is needed.
2. Click **Open audio** and fill in **Map settings**.
3. Press `Space` and record along to the music.
4. Click **Export .osz** and open the file with osu!.

The app is unsigned, so Windows SmartScreen may show a warning.

| Action | Input |
|---|---|
| Play / pause | `Space` |
| Hit circle | Click, `Z` or `X` |
| Slider | Drag or hold |
| Seek 1 second | `Left` / `Right` |
| Undo | `Ctrl` + `Z` |
| Delete an object | Pause near its time, click it, press `Delete` |

## Tech stack

| Part | Technology |
|---|---|
| Desktop shell | Electron |
| Interface | HTML, CSS, Canvas 2D, plain JavaScript |
| Audio playback | `HTMLAudioElement` |
| Audio conversion | FFmpeg via `ffmpeg-static` |
| Archive creation | `fflate` |
| Tests | `node:test` |
| Code checks | ESLint, TypeScript `checkJs` |
| Packaging | electron-builder (portable target) |

There is no UI framework, bundler or backend server.

## Project structure

```
.
├── main.js           Main process: window, dialogs, audio conversion, saving
├── preload.js        Safe bridge between the interface and the main process
├── index.html        Layout and styles
├── app.js            Input, playback, canvas and timeline rendering
├── domain.js         Pure logic: coordinates, timing, sliders, .osu output
├── osz.js            Builds the .osz archive
├── domain.test.js    Unit tests
├── eslint.config.js  Lint rules
├── tsconfig.json     Type check settings
├── build.ps1         Windows build script
└── package.json      Dependencies and packaging settings
```

## How it works

### Architecture

The interface has no direct file system access. It calls two functions exposed by `preload.js`, `load` and `save`, and the main process does the rest over Electron IPC. Game logic lives in `domain.js`, which uses neither the DOM nor Node.js, so it can be tested on its own.

### Audio

MP3 and OGG files are used as they are. M4A and WAV are converted to 192 kbps MP3 with FFmpeg. The same audio is played in the editor and packed into the map.

### Timing

All timestamps are stored in milliseconds of the original 1.0x song. An input event is mapped like this:

```
songTime = mediaTime + (eventTime - sampleTime) * playbackRate
```

`mediaTime` is the last player position read by the app, and `sampleTime` is the moment it was read. While paused, `songTime` equals `mediaTime`.

### Playfield

Objects use the osu! coordinate space of 512x384. The playfield scales with the window, keeps its aspect ratio and leaves a margin so circles on the edges are not clipped. Circle radius is `54.4 - 4.48 * CS`.

### Circles and sliders

- A press shorter than 250 ms that moves less than 12 units becomes a circle.
- A longer press without movement becomes a short 50-unit slider.
- A drag becomes a slider. Its path is simplified with the Ramer-Douglas-Peucker algorithm.

Each slider gets its own inherited timing point, so its velocity matches the recorded duration. `SliderMultiplier` is 1.4, and velocity is limited to 0.1x–10x. When the limit applies, the slider length is adjusted instead.

### Export

The app writes the `osu file format v14` format with `[General]`, `[Metadata]`, `[Difficulty]`, `[TimingPoints]` and `[HitObjects]` sections. A `.osz` file is a ZIP archive containing the `.osu` file and the audio.

## Development

Requires Node.js 22 or newer.

```powershell
git clone https://github.com/newdakha/OSU-BeatMaker.git
cd OSU-BeatMaker
npm ci
npm start
```

| Command | Purpose |
|---|---|
| `npm start` | Run the app |
| `npm test` | Run unit tests |
| `npm run lint` | Run ESLint and the type check |
| `npm run dist` | Build the portable `.exe` into `release/` |
| `.\build.ps1` | Install, check, test and build |

Unit tests cover timing at different speeds, pause and seek, coordinate scaling, object formatting, slider duration and `.osz` contents. The type check does not include `app.js`.

## Known limitations

- Sliders consist of straight segments.
- Objects cannot overlap in time.
- Spinners, new combos and hitsound editing are not supported.
- One BPM per map.
- Editor approach circles always last 800 ms, regardless of AR.
- No input latency calibration.

## License

[GPL-3.0](LICENSE). The app bundles FFmpeg, which has its own license terms.

---

<sub>Unofficial fan project, not affiliated with osu! or ppy Pty Ltd.</sub>
