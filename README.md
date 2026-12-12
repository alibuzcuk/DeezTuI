# DezTUI — SpoTUI-style terminal theme for Deezer (DeezMod)

A single-file visual theme for the Deezer desktop app, inspired by SpoTUI.
It only changes appearance (colors, font, layout accents). It does **not**
change tracks, playback, or accounts — visual only.

// DezTUI // BY BUZCUK

## Manual install

1. Copy **`deezTui.js`** into your DeezMod plugins folder:
   `%LOCALAPPDATA%\DeezMod\Data\plugins`
   - If an old `deezTui.js` is already there, rename/backup it first
     (e.g. `deezTui.js.bak`) instead of deleting it.
2. Fully close Deezer (check the system tray) and reopen it.
3. The terminal bar appears at the top:
   `buz@deezer:~$ help | play | pause | search | lyrics | theme | visualizer | fullscreen | wallpaper`

> Tip: On Windows, press `Win+R`, type `%localappdata%\DeezMod\Data\plugins`, hit Enter.

## Uninstall

Delete (or rename) `deezTui.js` in the plugins folder and restart Deezer.
That is all — no other files need touching.

## Commands

Click a word in the top bar, or type in the command panel / console
(`window.tui("help")`):

| Command | What it does |
|---|---|
| `help` | Opens the command list panel |
| `play` / `pause` | Play / pause |
| `search <text>` | Focuses Deezer search (and types the query) |
| `lyrics` | Opens Deezer's native lyrics, restyled in terminal colors |
| `theme` | Opens the theme picker |
| `tui -t pull <theme_id>` | Switch theme instantly |
| `visualizer` | Toggles the little equalizer bars |
| `fullscreen` | Toggles fullscreen |
| `playlist` / `queue` | Lists tracks found on the current page |
| `tui -wp <url> [-o <opacity>]` | Set a wallpaper from a URL |
| `tui -wp picker` | Pick a wallpaper file from your computer |
| `tui -wp off` | Turn the wallpaper off |

## Themes

- `orange-terminal` (default) — orange `#FFB000` + green `#33FF66` on black
- `green-terminal` — green/orange swapped
- `red-dark-anime` — dark red anime palette
- `deep-dark-purple` — deep dark purple (`purple`, `dark`, `mor` also work)

Aliases: `orange`, `green`, `red`, `purple`, `dark-purple`, `mor`, `turuncu`,
`yesil`, `kirmizi`.

## Wallpaper

- From a URL: `tui -wp https://… [-o 0.4]`
- From your own file: click **wallpaper** in the top bar, then
  “Pick background (from your file)”, or type `tui -wp picker`.
- Files over 512 KB are automatically resized (max 1920px, JPEG) so they fit
  browser storage and stay saved after restarting Deezer.

## Player & lyrics

- The player's own progress bar is restyled with a block pattern
  (no separate fake progress bar).
- Lyrics use Deezer's native synced lyrics view, full-screen with your
  wallpaper blurred behind it, recolored to the active theme (active line
  big and highlighted, others muted).

## Languages

Panel texts follow Deezer's language automatically (detected from the
`dz_lang` cookie): **Turkish** when Deezer is set to Turkish, **English**
otherwise.

## Notes

- Single file, no dependencies. Settings (theme, wallpaper, colors) are kept
  in `localStorage` under `spotui-deezer-settings-v1`.
- Font: JetBrains Mono (loaded from Google Fonts; falls back to monospace
  offline).
- Requires [DeezMod](https://github.com/DeezMod/DeezMod) and Deezer desktop.

---
