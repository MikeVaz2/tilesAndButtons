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

Live demo: https://tilesbuttons.github.io/tilesAndButtons/

## Develop

Requires Node 22+. In a package folder (`theme/`, `components/` or `space/`):

```sh
npm install
npm test
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for how the packages fit together, [CONTRIBUTING.md](CONTRIBUTING.md) to propose a change, and [SECURITY.md](SECURITY.md) to report a vulnerability. MIT license, see [LICENSE](LICENSE).

## Decks

Philosophy decks live in `decks/<name>/` and are built with [tilesDeck](https://github.com/tilesbuttons/tilesDeck). Clone tilesDeck next to this repository and run `npm install` there. Then build the theming deck from the tilesDeck folder. The output goes to a git-ignored `dist/`.

```sh
node bin/build.js ../tilesAndButtons/decks/theming ../tilesAndButtons/decks/theming/dist --title "Theming"
node bin/serve.js ../tilesAndButtons/decks/theming/dist 8080
```

## How this repo is synced

This repo is a snapshot of the maintainers' main repository. A sync script copies the `tilesAndButtons` folder here, so the history starts fresh and the full history stays upstream.

Pull requests are welcome here. We apply them upstream and the next sync brings them back.
