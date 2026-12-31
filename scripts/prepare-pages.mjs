import fs from "node:fs";
import path from "node:path";

const publicDir = path.resolve(".output/public");
const outDir = path.resolve("dist-pages");

function findShell(dir) {
  const candidates = ["index.html", "_shell.html", "index.html/index.html"];
  for (const name of candidates) {
    const file = path.join(dir, name);
    if (fs.existsSync(file) && fs.statSync(file).isFile()) return file;
  }
  const nested = [];
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".html")) nested.push(full);
    }
  };
  if (fs.existsSync(dir)) walk(dir);
  return nested[0] ?? null;
}

const shell = findShell(publicDir);
if (!shell) {
  console.error("Pages build did not produce an HTML shell in .output/public");
  if (fs.existsSync(publicDir)) console.error(fs.readdirSync(publicDir).join("\n"));
  process.exit(1);
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.cpSync(publicDir, outDir, { recursive: true });

const indexPath = path.join(outDir, "index.html");
if (path.resolve(shell) !== path.resolve(path.join(publicDir, "index.html"))) {
  fs.copyFileSync(shell, indexPath);
}
// GitHub Pages serves 404.html for unknown paths, which keeps refreshes and deep links on the app shell.
fs.copyFileSync(indexPath, path.join(outDir, "404.html"));
fs.writeFileSync(path.join(outDir, ".nojekyll"), "");
console.log(`Prepared GitHub Pages output from ${path.relative(process.cwd(), shell)}`);
