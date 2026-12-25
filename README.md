# osu! Tap Recorder
Build on Windows: `.\build.ps1`. Output: `release\OsuTapRecorder-1.0.0-portable.exe`.
From Linux/macOS: `npm_config_platform=win32 npm ci && npm run dist` (fetches the Windows FFmpeg).
Controls: Space play/pause, click or Z/X record, drag or hold for sliders, arrows seek, Ctrl+Z undo, Delete removes the selected object (pause, then click it).
