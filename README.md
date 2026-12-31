<div align="center">

# Shortlinks

![Shortlinks icon](src/icons/favicon-128x128.png)

**Local go/ links for your browser: free, ad-free, no account, nothing leaves your machine.**

[![License](https://img.shields.io/badge/license-MIT-blue?style=for-the-badge)](LICENCE)

</div>

---

## What is it?

Type **`go`** + **`space`** + **`your-shortcut`** in the address bar and press Enter to jump straight to a saved URL.

```
go youtube   → https://youtube.com
go classes   → your student schedule
go gmail     → https://mail.google.com
```

- **Local only:** shortcuts live in your browser's local storage. No sign-in, no server, no tracking.
- **Fast:** shortcuts are cached in memory and the extension warms up as soon as you type `go `.
- **Autocomplete:** matching shortcuts show up as you type; exact and prefix matches come first.
- **Open several tabs at once:** put multiple URLs in one shortcut (one per line) and `go school` opens them all.
- **Quick add:** right-click a page, tab or link and choose **Create shortlink**, or press **Alt+Shift+G**. The form opens with the URL filled in and a suggested name selected.
- **Import / export:** back up or move your shortcuts as JSON from the settings page.
- **Works in Firefox-based browsers** (Firefox, Zen, …) and Chromium browsers (Chrome, Edge, Brave).

Tip: **Alt+Enter** opens the shortcut in a new tab.

### go/ links (Firefox and Zen)

You can also type **`go/youtube`** with a slash. Anything after the shortcut name is added to the URL, so with `gh` → `https://github.com`, typing `go/gh/mozilla` opens `https://github.com/mozilla`.

One-time setup: open `about:config` and create the boolean setting `browser.fixup.domainwhitelist.go` set to `true`. Without it, Firefox treats `go/...` as a search instead of an address. Firefox also offers to set it if you type `go` and choose "Did you mean to go to http://go/?".

---

## Install

### Firefox / Zen

Install from **[Firefox Add-ons](https://addons.mozilla.org/firefox/addon/shortlinks/)**. Updates install automatically.

To try a development build instead (until the browser restarts):

1. Run `node build.js firefox`
2. Open `about:debugging#/runtime/this-firefox`
3. Click **Load Temporary Add-on** and pick `dist-firefox/manifest.json`

### Chrome / Edge / Brave

1. Run `node build.js chrome`
2. Open `chrome://extensions/` and enable **Developer mode**
3. Click **Load unpacked** and select `dist-chrome`

---

## Development

```bash
git clone https://github.com/Michaell14/go-link.git
cd go-link
npm install
npm test            # run the test suite
npm run build       # builds dist-chrome/ and dist-firefox/
```

The extension's address-bar logic lives in `src/background.js`. The settings and popup pages are in `src/pages/` and `src/ui/`.

---

## Releasing

Releases are submitted to addons.mozilla.org by the GitHub Action, using the `AMO_JWT_ISSUER` and `AMO_JWT_SECRET` repository secrets ([API keys](https://addons.mozilla.org/developers/addon/api/key/)).

1. Start a release with a version higher than the last one:
   - On GitHub, open **Actions → Build Extensions → Run workflow** and enter a version such as `1.4.0`, or
   - push a branch named `release/v1.4.0`.
2. The Action submits that version for Mozilla's review and creates a GitHub release with the unsigned builds. Once approved, it appears on the add-on page and installed copies update.

The store listing text (summary, description, categories, reviewer notes) lives in `amo/metadata.json` and is sent with each release, so edit it there. Screenshots for the listing are in `amo/screenshots/` and are uploaded by hand in the [Developer Hub](https://addons.mozilla.org/developers/addons).

---

## Credits

Shortlinks is a fork of [GoGo](https://github.com/Axthauvin/gogo) by [@axthauvin](https://github.com/Axthauvin), used under the MIT License. Changes in this fork include faster shortcut lookups, keeping URL capitalization intact, opening links without `https://` correctly, and fewer browser permissions.

## License

MIT. See [LICENCE](LICENCE).
