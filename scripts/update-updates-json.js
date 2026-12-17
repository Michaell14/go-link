// Adds a release to updates.json, the file Firefox polls (via the manifest's
// browser_specific_settings.gecko.update_url) to auto-update the add-on.
//
// Usage: node scripts/update-updates-json.js <version> <signed.xpi> [owner/repo]
import fs from "fs";
import crypto from "crypto";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const [version, xpiPath, repo = "Michaell14/go-link"] = process.argv.slice(2);

if (!version || !xpiPath) {
  console.error("Usage: node scripts/update-updates-json.js <version> <xpi> [owner/repo]");
  process.exit(1);
}

const manifest = JSON.parse(
  fs.readFileSync(path.join(root, "manifest.firefox.json"), "utf8")
);
const addonId = manifest.browser_specific_settings.gecko.id;

const file = path.join(root, "updates.json");
const data = fs.existsSync(file)
  ? JSON.parse(fs.readFileSync(file, "utf8"))
  : { addons: {} };
data.addons[addonId] ??= { updates: [] };

const hash = crypto
  .createHash("sha256")
  .update(fs.readFileSync(xpiPath))
  .digest("hex");

const updates = data.addons[addonId].updates.filter((u) => u.version !== version);
updates.push({
  version,
  update_link: `https://github.com/${repo}/releases/download/v${version}/go-link-firefox.xpi`,
  update_hash: `sha256:${hash}`,
});
data.addons[addonId].updates = updates;

fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
console.log(`updates.json: ${addonId} ${version} sha256:${hash}`);
