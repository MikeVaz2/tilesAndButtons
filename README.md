# tilesAndButtons

Themeable web components for tile-based pages and decks. Plain CSS and native custom elements. No build step to use them, no framework.

| Package | What it does | npm |
|---------|--------------|-----|
| [`theme/`](theme/README.md) | Color tokens that follow the viewer's OS setting, an `inverse` theme and a `<tb-theme>` control | `@tilesbuttons/theme` |
| [`components/`](components/README.md) | Buttons and the swipe gesture | `@tilesbuttons/components` |
| [`space/`](space/README.md) | A spacing scale in `rem` | `@tilesbuttons/space` |

## Quick start

```sh
npm i @tilesbuttons/theme @tilesbuttons/components
```

Then load the theme CSS and the components script on your page. Each package README has the exact lines.

## Demo

Demo link: not public yet. It is added here when the demo site is live.

## Develop

Requires Node 22+. In a package folder (`theme/`, `components/` or `space/`):

```sh
npm install
npm test
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for how the packages fit together, [CONTRIBUTING.md](CONTRIBUTING.md) to propose a change, and [SECURITY.md](SECURITY.md) to report a vulnerability. MIT license, see [LICENSE](LICENSE).

## Decks

Philosophy decks live in `decks/<name>/` and are built with tilesDeck (public soon). The commands below are written relative to the LifeStyle monorepo root, where tilesDeck lives in `projects/tilesDeck/`. Theming deck (output in git-ignored `dist/`; preview with `node projects/tilesDeck/bin/serve.js projects/tilesAndButtons/decks/theming/dist 8080`):

```sh
node projects/tilesDeck/bin/build.js projects/tilesAndButtons/decks/theming projects/tilesAndButtons/decks/theming/dist --title "Theming"
```
