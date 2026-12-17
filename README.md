<div align="center">

# Go Link

![Go Link icon](src/icons/favicon-128x128.png)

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
- **Import / export:** back up or move your shortcuts as JSON from the settings page.
- **Works in Firefox-based browsers** (Firefox, Zen, …) and Chromium browsers (Chrome, Edge, Brave).

Tip: **Alt+Enter** opens the shortcut in a new tab.

### go/ links (Firefox and Zen)

You can also type **`go/youtube`** with a slash. Anything after the shortcut name is added to the URL, so with `gh` → `https://github.com`, typing `go/gh/mozilla` opens `https://github.com/mozilla`.

One-time setup: open `about:config` and create the boolean setting `browser.fixup.domainwhitelist.go` set to `true`. Without it, Firefox treats `go/...` as a search instead of an address. Firefox also offers to set it if you type `go` and choose "Did you mean to go to http://go/?".

---

## Install

### Firefox / Zen

**Temporary (until the browser restarts):**

1. Run `node build.js firefox`
2. Open `about:debugging#/runtime/this-firefox`
3. Click **Load Temporary Add-on** and pick `dist-firefox/manifest.json`

**Permanent:** the `.xpi` must be signed by Mozilla. Tagging a release (`v*`) runs the GitHub Action, which signs it as an unlisted add-on if the `AMO_JWT_ISSUER` and `AMO_JWT_SECRET` repository secrets are set (get them from [addons.mozilla.org API keys](https://addons.mozilla.org/developers/addon/api/key/)). Then drag the signed `go-link-firefox.xpi` from the release into the browser.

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

## Credits

Go Link is a fork of [GoGo](https://github.com/Axthauvin/gogo) by [@axthauvin](https://github.com/Axthauvin), used under the MIT License. Changes in this fork include faster shortcut lookups, keeping URL capitalization intact, opening links without `https://` correctly, and fewer browser permissions.

## License

MIT. See [LICENCE](LICENCE).
