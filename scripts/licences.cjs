// Lists every package that ships in the app, with its licence. Run after changing dependencies.
// Fails if one of them isn't under a known open source licence.
const { execSync } = require("child_process");
const fs = require("fs"), path = require("path");
const OPEN = /^\(?(MIT|ISC|BSD-[23]-Clause|Apache-2\.0|OFL-1\.1|0BSD|CC0-1\.0|Unlicense|Zlib|BlueOak-1\.0\.0)\b/;
const dirs = execSync("npm ls --omit=dev --all --parseable", { encoding: "utf8" }).trim().split("\n").slice(1);
const out = [], bad = [], seen = new Set();
for (const d of dirs.sort()) {
  const p = JSON.parse(fs.readFileSync(path.join(d, "package.json"), "utf8"));
  if (seen.has(p.name) || p.name.startsWith("@types/")) continue;
  seen.add(p.name);
  const lic = typeof p.license === "string" ? p.license : p.license?.type ?? "unknown";
  if (!OPEN.test(lic)) bad.push(`${p.name}: ${lic}`);
  const f = fs.readdirSync(d).find((n) => /^(licen[cs]e|copying)/i.test(n));
  out.push(`${p.name} ${p.version} (${lic})\n\n${f ? fs.readFileSync(path.join(d, f), "utf8").trim() : "Licence text: see the project's page."}`);
}
if (bad.length) { console.error("Not open source:\n" + bad.join("\n")); process.exit(1); }
out.push("AndroidX, Kotlin and Material libraries (Apache-2.0)\n\nhttps://www.apache.org/licenses/LICENSE-2.0");
fs.writeFileSync("src/data/licences.txt", out.join("\n\n" + "-".repeat(40) + "\n\n") + "\n");
console.log(`${out.length} licences written`);
