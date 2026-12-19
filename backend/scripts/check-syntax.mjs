// Syntax-checks every JavaScript file in the project WITHOUT running it. Use it after every copy-paste:  npm run check
import { readdirSync, readFileSync, writeFileSync, statSync, mkdtempSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const folders = ["backend/src", "backend/tests", "backend/scripts", "frontend/js"];
const tmp = mkdtempSync(join(tmpdir(), "paperclip-check-"));
let failures = 0;

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : /\.(m?js)$/.test(name) ? [p] : [];
  });
}

for (const folder of folders) {
  let files = [];
  try { files = walk(join(root, folder)); } catch { continue; } // folder not created yet: skip
  for (const file of files) {
    const copy = join(tmp, "check.mjs"); // .mjs makes Node treat the code as a modern module
    writeFileSync(copy, readFileSync(file, "utf8"));
    const result = spawnSync(process.execPath, ["--check", copy], { encoding: "utf8" });
    const label = file.slice(root.length + 1).replaceAll("\\", "/");
    if (result.status === 0) console.log(`OK    ${label}`);
    else { failures++; console.log(`FAIL  ${label}\n${result.stderr.split("\n").slice(0, 6).join("\n")}`); }
  }
}
console.log(failures ? `\n${failures} file(s) have a syntax error.` : "\nAll files passed the syntax check.");
process.exit(failures ? 1 : 0);
