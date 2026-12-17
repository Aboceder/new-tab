# New Tab — Bookmarks Start Page

English | [简体中文](./README.zh-CN.md)

A Chrome new tab replacement built with React, TypeScript, and shadcn/ui. It turns the new tab into a personal bookmark launcher: bookmark tiles grouped by folder, fast keyboard search, and customizable themes.

## Features

### Bookmarks

- Reads Chrome bookmarks and groups them by folder as an icon-tile grid.
- The **All** view sorts bookmarks by most recently added.
- Drag a bookmark onto a folder tab to move it between folders.
- Context menu on each tile: favorite, edit, delete.
- **Favorites** folder for one-screen access to frequently used bookmarks.
- Selected folder tab is remembered per tab session (`sessionStorage`), so returning from a bookmark restores the view while a new tab starts at Favorites.

### Search

- The search box matches local bookmark titles and URLs in real time and shows each result's folder path.
- `/` or `Cmd/Ctrl+K` focuses the search box; arrow keys move through results and `Enter` opens the selected one.
- Typing a URL (for example `github.com`) and pressing `Enter` opens it directly without going through a search engine.
- With no bookmark match, `Enter` searches Google or Baidu; the engine toggle sits inside the search box and persists.

### Icons

- In the extension, icons come from Chrome's built-in `_favicon` library (the same source as the bookmark manager) with zero network requests.
- In browser development mode, icons fall back to a Cloudflare Worker favicon service.
- When a site has no icon, a letter avatar is generated from the domain.

### Appearance

- Light, dark, and system modes.
- Custom primary color from a preset palette or the color picker.
- Optional Splash Cursor fluid effect behind the cursor, with a master switch and tunable simulation parameters (dissipation, curl, splat radius/force, resolution, pressure, color update speed, rainbow mode).

### Settings

- Dedicated settings page reachable from the corner entry, covering appearance mode, primary color, and Splash Cursor parameters, with reset-to-default support.

## Tech stack

- React 19 + TypeScript
- Vite 7
- Tailwind CSS 4 + shadcn/ui (Radix UI)
- React Router
- Lucide icons
- Chrome Extensions Manifest V3

## Getting started

Requirements: Node.js and pnpm.

```bash
pnpm install
pnpm dev        # Browser preview at http://localhost:5173
pnpm build      # Build the extension into dist/ (manifest.json included)
pnpm lint       # ESLint
pnpm preview    # Preview the production build
```

`pnpm build` compiles TypeScript, builds the React app, and copies `manifest.json` into `dist/` automatically.

## Install in Chrome

1. Run `pnpm build`.
2. Open `chrome://extensions/` and enable **Developer mode**.
3. Click **Load unpacked** and select the project's `dist` directory.
4. Open a new tab to use it.

> Note: after changing `manifest.json` (for example permissions), rebuild and click the reload button for the extension on `chrome://extensions`. Refreshing the page alone is not enough.

### Build output and notes

- `pnpm build` runs `tsc -b` and `vite build`; the Vite plugin copies `manifest.json` into `dist/`, so `dist/` is a self-contained unpacked extension.
- Keep the icon files referenced by `manifest.json` in `public/` so they are copied into `dist/`.
- Any Chrome API or capability beyond the defaults requires adding the matching permission to `manifest.json`.
- Production builds are minified and ready for distribution.

### Publishing to the Chrome Web Store

1. Zip the contents of `dist/`.
2. Open the [Chrome Web Store developer dashboard](https://chrome.google.com/webstore/developer/dashboard).
3. Upload the zip and fill in the listing details.

## Permissions

| Permission | Purpose |
| --- | --- |
| `bookmarks` | Read, edit, move, and delete bookmarks |
| `favicon` | Display site icons through Chrome's built-in `_favicon` API |
| `host_permissions` | Network access for the favicon service fallback |

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `/` | Focus the search box (when not typing in an input) |
| `Cmd/Ctrl + K` | Focus the search box |
| `↑` / `↓` | Move through search results |
| `Enter` | Open the selected bookmark, or open the typed URL / search |
| `Esc` | Clear the search |

## Project structure

```
manifest.json            Extension manifest (MV3, overrides newtab)
index.html               Entry HTML
vite.config.ts           Vite configuration (copies manifest.json to dist/)
src/
  main.tsx               React entry
  App.tsx                Routes (bookmarks / settings)
  pages/
    BookmarksPage.tsx    Bookmark grid, folder tabs, search
    SettingsPage.tsx     Appearance and Splash Cursor settings
  components/            Layout, bookmark tile, edit dialog, favicon, Splash Cursor, UI primitives
  services/              Bookmark, favorite, and favicon services
  lib/                   Theme helpers, Splash Cursor settings, toast, utils
  types/                 Chrome bookmark and API typings
public/                  Static assets copied to dist/
```

## License

[MIT](./LICENSE)
