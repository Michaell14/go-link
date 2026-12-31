const browserAPI = typeof browser !== "undefined" ? browser : chrome;
const storage = browserAPI.storage;

// Detect Firefox to avoid showing Chrome-specific markup like <match>/<dim>
const isFirefox = typeof browser !== "undefined";

// ---------------------------------------------------------------------------
// In-memory cache of shortcuts and options.
//
// Reading storage.local on every keystroke/Enter adds an async round-trip each
// time. Instead, keep the data in memory, keyed by alias for O(1) lookups,
// and keep it in sync through storage.onChanged.
// ---------------------------------------------------------------------------
let shortcutList = []; // [{ alias, url }] in stored order (for suggestions)
let shortcutMap = new Map(); // alias -> url
let options = {};
let cacheReady = null; // Promise resolving once the cache is loaded

function setShortcuts(list) {
  shortcutList = Array.isArray(list) ? list : [];
  shortcutMap = new Map(shortcutList.map((item) => [item.alias, item.url]));
}

function loadCache() {
  if (!cacheReady) {
    cacheReady = storage.local
      .get(["aliases", "options"])
      .then((data) => {
        setShortcuts(data.aliases);
        options = data.options || {};
      })
      .catch((err) => {
        cacheReady = null; // allow a retry on the next event
        throw err;
      });
  }
  return cacheReady;
}

storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.aliases) setShortcuts(changes.aliases.newValue);
  if (changes.options) options = changes.options.newValue || {};
});

// Start loading as soon as the background page wakes up.
loadCache();

// A shortcut can hold several URLs separated by whitespace (one per line in
// the form); "go school" then opens all of them.
function splitUrls(value) {
  return String(value || "").split(/\s+/).filter(Boolean);
}

// Text shown for a shortcut in the address bar dropdown.
function describeTarget(url) {
  const urls = splitUrls(url);
  return urls.length > 1 ? `${urls.length} tabs: ${urls.join(", ")}` : url;
}

// Open extra URLs of a group as background tabs right after `openerTab`,
// in the order they were saved.
async function openRestInBackground(urls, openerTab) {
  let index = openerTab && openerTab.index >= 0 ? openerTab.index : undefined;
  for (const url of urls) {
    const props = { url, active: false };
    if (index !== undefined) {
      props.index = ++index;
      props.windowId = openerTab.windowId;
    }
    await browserAPI.tabs.create(props);
  }
}

// Make sure URLs open as web pages even if saved without a scheme
// (e.g. "youtube.com" would otherwise resolve relative to the extension).
function toNavigableUrl(url) {
  // "localhost:3000" has a port, not a scheme
  return /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(url) ? url : "https://" + url;
}

// ---------------------------------------------------------------------------
// Omnibox
// ---------------------------------------------------------------------------

// Fires as soon as the user types "go " — warm the cache before they press
// Enter, so a suspended background page is ready in time.
browserAPI.omnibox.onInputStarted.addListener(() => {
  loadCache();
});

// omnibox autocomplete - show suggestions as user types
browserAPI.omnibox.onInputChanged.addListener(async (text, suggest) => {
  await loadCache();
  const query = (text || "").trim().toLowerCase();

  // Always call suggest(): the browser waits for it before considering the
  // query complete.
  if (options.enableAutocomplete === false || !query) {
    browserAPI.omnibox.setDefaultSuggestion({
      description: "Type a shortcut name",
    });
    suggest([]);
    return;
  }

  if (shortcutList.length === 0) {
    browserAPI.omnibox.setDefaultSuggestion({
      description: "No shortcuts created yet",
    });
    suggest([]);
    return;
  }

  // Exact match first, then prefix matches, then substring matches.
  const matches = [];
  const exact = shortcutMap.get(query);
  if (exact !== undefined) matches.push({ alias: query, url: exact });
  for (const item of shortcutList) {
    if (item.alias !== query && item.alias.startsWith(query)) matches.push(item);
  }
  for (const item of shortcutList) {
    if (!item.alias.startsWith(query) && item.alias.includes(query)) {
      matches.push(item);
    }
  }
  matches.length = Math.min(matches.length, 10);

  if (matches.length === 0) {
    browserAPI.omnibox.setDefaultSuggestion({
      description: isFirefox
        ? `Create new shortcut: ${text}`
        : `Create new shortcut: <match>${escapeXml(text)}</match>`,
    });
    suggest([]);
    return;
  }

  // Set the first match as the default suggestion (appears at top, highlighted)
  const firstMatch = matches[0];
  browserAPI.omnibox.setDefaultSuggestion({
    description: isFirefox
      ? `${firstMatch.alias} → ${describeTarget(firstMatch.url)}`
      : `<match>${escapeXml(firstMatch.alias)}</match> → <url>${escapeXml(
          describeTarget(firstMatch.url)
        )}</url>`,
  });

  // Show remaining matches in dropdown
  suggest(
    matches.slice(1).map((item) => ({
      content: item.alias,
      description: isFirefox
        ? `${item.alias} → ${describeTarget(item.url)}`
        : `<match>${escapeXml(item.alias)}</match> → <dim>${escapeXml(
            describeTarget(item.url)
          )}</dim>`,
    }))
  );
});

// Chrome's omnibox descriptions are XML; unescaped "&" (common in URLs)
// makes the suggestion fail to render.
function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function isNewTabOrInternalPage(url) {
  return (
    url === "" ||
    url.startsWith("about:") ||
    url.startsWith("chrome://") ||
    url.startsWith("moz-extension://") ||
    url.startsWith("chrome-extension://")
  );
}

// omnibox handling: user types "go <something>" in the address bar
browserAPI.omnibox.onInputEntered.addListener(async (text, disposition) => {
  const query = (text || "").trim().toLowerCase();
  if (!query) return;

  // Look up the shortcut and the current tab in parallel.
  const [, tabs] = await Promise.all([
    loadCache(),
    browserAPI.tabs.query({ active: true, currentWindow: true }),
  ]);

  const shortcutUrl = shortcutMap.get(query);
  const targets =
    shortcutUrl !== undefined
      ? splitUrls(shortcutUrl).map(toNavigableUrl)
      : [
          browserAPI.runtime.getURL(
            `src/settings.html?create=${encodeURIComponent(query)}`
          ),
        ];
  const [target, ...rest] = targets;

  // Alt/Cmd+Enter etc. explicitly ask for a new tab.
  if (disposition === "newForegroundTab" || disposition === "newBackgroundTab") {
    const first = await browserAPI.tabs.create({
      url: target,
      active: disposition === "newForegroundTab",
    });
    await openRestInBackground(rest, first);
    return;
  }

  const currentTab = tabs[0];
  const currentUrl = (currentTab && currentTab.url) || "";

  // Reuse the tab if it's a new-tab/internal page, or if the user prefers it
  // (only for found shortcuts). Otherwise open a new tab.
  if (
    currentTab &&
    (isNewTabOrInternalPage(currentUrl) ||
      (shortcutUrl !== undefined && options.tabBehavior === "replaceTab"))
  ) {
    browserAPI.tabs.update(currentTab.id, { url: target });
    await openRestInBackground(rest, currentTab);
  } else {
    const first = await browserAPI.tabs.create({ url: target });
    await openRestInBackground(rest, first);
  }
});

// ---------------------------------------------------------------------------
// go/ links: typing "go/youtube" in the address bar makes the browser request
// http://go/youtube. Catch that request before it hits the network and
// redirect it to the saved URL. Extra path segments are appended, so with
// "gh" → https://github.com, "go/gh/mozilla" opens https://github.com/mozilla.
//
// Firefox only (MV2 blocking webRequest). Firefox needs
// browser.fixup.domainwhitelist.go = true in about:config so it treats
// "go/..." as an address instead of a search.
// ---------------------------------------------------------------------------
function resolveGoUrl(requestUrl) {
  const { pathname, search, hash } = new URL(requestUrl);
  const [rawAlias = "", ...rest] = pathname.replace(/^\/+/, "").split("/");
  const alias = decodeURIComponent(rawAlias).toLowerCase();
  if (!alias) return { alias: "", urls: [] };

  const base = shortcutMap.get(alias);
  if (base === undefined) return { alias, urls: [] };

  const extra = rest.join("/");
  const urls = splitUrls(base).map((u) => {
    let url = toNavigableUrl(u);
    if (extra) url = url.replace(/\/+$/, "") + "/" + extra;
    if (search) url += (url.includes("?") ? "&" : "?") + search.slice(1);
    if (hash) url += hash;
    return url;
  });
  return { alias, urls };
}

if (browserAPI.webRequest && browserAPI.webRequest.onBeforeRequest) {
  browserAPI.webRequest.onBeforeRequest.addListener(
    async (details) => {
      await loadCache();
      const { alias, urls } = resolveGoUrl(details.url);
      if (urls.length) {
        // A group opens its other URLs as tabs next to this one.
        if (urls.length > 1 && details.tabId >= 0) {
          browserAPI.tabs
            .get(details.tabId)
            .then((tab) => openRestInBackground(urls.slice(1), tab))
            .catch(() => openRestInBackground(urls.slice(1)));
        }
        return { redirectUrl: urls[0] };
      }

      // Unknown alias (or bare "go/"): open the settings page instead.
      // Extension pages can't be a redirect target without exposing them
      // to websites, so navigate the tab and cancel this request.
      const settings = browserAPI.runtime.getURL(
        alias
          ? `src/settings.html?create=${encodeURIComponent(alias)}`
          : "src/settings.html"
      );
      if (details.tabId >= 0) {
        browserAPI.tabs.update(details.tabId, { url: settings });
      }
      return { cancel: true };
    },
    { urls: ["*://go/*"], types: ["main_frame"] },
    ["blocking"]
  );
}

// ---------------------------------------------------------------------------
// Quick add: right-click menu and keyboard shortcut open the create form with
// the page (or link) URL filled in.
// ---------------------------------------------------------------------------
function isWebUrl(url) {
  return typeof url === "string" && /^(https?|file|ftp):/i.test(url);
}

function openQuickAdd(url, tab) {
  const settings = browserAPI.runtime.getURL("src/settings.html");
  const target = isWebUrl(url)
    ? `${settings}?url=${encodeURIComponent(url)}`
    : `${settings}?section=list`;
  const props = { url: target };
  if (tab && tab.index >= 0) {
    props.index = tab.index + 1; // open right next to the current tab
    if (tab.windowId !== undefined) props.windowId = tab.windowId;
  }
  browserAPI.tabs.create(props);
}

const menus = browserAPI.menus || browserAPI.contextMenus;
const MENU_PAGE = "shortlinks-add-page";
const MENU_LINK = "shortlinks-add-link";

function createMenus() {
  if (!menus) return;
  // Promise form works for both Firefox (browser.*) and Chrome MV3.
  Promise.resolve(menus.removeAll()).then(() => {
    const pageContexts = ["page"];
    // Firefox also supports right-clicking a tab
    if (isFirefox) pageContexts.push("tab");
    menus.create({
      id: MENU_PAGE,
      title: "Create shortlink for this page",
      contexts: pageContexts,
      documentUrlPatterns: ["http://*/*", "https://*/*", "file:///*"],
    });
    menus.create({
      id: MENU_LINK,
      title: "Create shortlink for this link",
      contexts: ["link"],
      targetUrlPatterns: ["http://*/*", "https://*/*"],
    });
  });
}

if (menus) {
  // Menus persist in Chrome but not across Firefox restarts, so create
  // them on install/update and on browser startup.
  browserAPI.runtime.onStartup.addListener(createMenus);
  menus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === MENU_LINK) openQuickAdd(info.linkUrl, tab);
    else if (info.menuItemId === MENU_PAGE) {
      openQuickAdd(info.pageUrl || (tab && tab.url), tab);
    }
  });
}

if (browserAPI.commands) {
  browserAPI.commands.onCommand.addListener(async (command) => {
    if (command !== "quick-add") return;
    const [tab] = await browserAPI.tabs.query({
      active: true,
      currentWindow: true,
    });
    openQuickAdd(tab && tab.url, tab);
  });
}

browserAPI.runtime.onInstalled.addListener((details) => {
  createMenus();
  if (details.reason === "install") {
    // Open the onboarding page in a new tab
    const settingsPath = browserAPI.runtime.getURL("src/settings.html");
    browserAPI.tabs.create({ url: settingsPath });
  }
});
