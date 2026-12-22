# Hiyori Character Voice Files

Place pre-recorded character voice files here for each dialog.

## File Naming Convention

Each voice file should be named after the dialog ID:

```
/voices/hiyori/{dialogId}.mp3
```

Example:
- `/voices/hiyori/greet_01.mp3` — "ようこそ、ヤスハブへ！"
- `/voices/hiyori/click_01.mp3` — "えへへ～"
- `/voices/hiyori/watch_05.mp3` — "完走おめでとう！素敵なアニメだったね。"

## Supported Dialog IDs

See `src/components/mascot/HiyoriVoice.ts` for the complete `VOICE_MANIFEST` with all dialog IDs and expected durations.

### Categories:
- **greet_*** — Greeting dialogs (4)
- **explore_*** — Explore page dialogs (4)
- **watch_*** — Watch page dialogs (5)
- **click_*** — Click/tap interactions (7)
- **drag_*** — Drag interactions (4)
- **time_*** — Time-based dialogs (6)
- **ach_*** — Achievement unlocks (4)
- **sys_*** — System messages (3)
- **season_*** — Seasonal events (3)
- **egg_*** — Easter eggs (3)

**Total: 43 dialogs**

## Audio Format Requirements

- **Format:** MP3 (recommended) or WAV
- **Sample Rate:** 44.1 kHz or 48 kHz
- **Channels:** Mono or Stereo
- **Bitrate:** 128-256 kbps (MP3)
- **Duration:** Match the duration in `VOICE_MANIFEST` (in seconds)

## How It Works

1. When a dialog is triggered, the system looks for `/voices/hiyori/{dialogId}.mp3`
2. If found → plays the character voice file
3. If not found → shows text-only dialog (no TTS fallback)
4. Voice files are cached in memory after first load

## Adding Voice Files

1. Record or obtain character voice lines for each dialog
2. Save as MP3 with the correct dialog ID filename
3. Place in `/public/voices/hiyori/`
4. Update `VOICE_MANIFEST` in `src/components/mascot/HiyoriVoice.ts` if duration differs
5. Rebuild: `npm run build`

## Voice Volume Control

Users can adjust voice volume in Settings → Voice → Volume (0-100%).
The system applies this volume multiplier to all character voice files.

## No TTS / AI Voice

This system **does not use** VOICEVOX, ElevenLabs, or any TTS/AI voice generation.
All voices must be pre-recorded character voice files.