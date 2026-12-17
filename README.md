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
- **Quick add:** right-click a page, tab or link and choose **Create go link**, or press **Alt+Shift+G**. The form opens with the URL filled in and a suggested name selected.
- **Auto-updates (Firefox / Zen):** signed releases update themselves.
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

**Permanent (signed by Mozilla):**

1. Sign in at [addons.mozilla.org](https://addons.mozilla.org) and open [API keys](https://addons.mozilla.org/developers/addon/api/key/). Generate credentials.
2. In this GitHub repo, go to **Settings → Secrets and variables → Actions** and add two repository secrets:
   - `AMO_JWT_ISSUER` = the JWT issuer
   - `AMO_JWT_SECRET` = the JWT secret
3. Start a release, in either of these ways:
   - On GitHub, open **Actions → Build Extensions → Run workflow** and enter a version such as `1.2.0`.
   - Or push a branch named `release/v1.2.0` (pushing a tag `v1.2.0` works too).
4. The GitHub Action signs the add-on as **unlisted** (only people with the file can install it; it isn't listed on the add-ons site) and attaches `go-link-firefox.xpi` to the release.
5. Download that file from the [latest release](https://github.com/Michaell14/go-link/releases/latest) and drag it into Firefox or Zen.

Installed copies (v1.2.0 and later) update themselves: each release adds an entry to `updates.json`, which Firefox checks about once a day. To update right away, open `about:addons`, click the gear icon and choose **Check for Updates**.

Each release needs a higher version number than the last signed one (`v1.1.1`, `v1.2.0`, …). The release version is set automatically, so you don't need to edit the manifests.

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
