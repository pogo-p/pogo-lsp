// Bundles the extension into dist/, with the licences of what is bundled.
const fs = require("node:fs");
const esbuild = require("esbuild");

const { metafile } = esbuild.buildSync({
  entryPoints: ["src/extension.ts"],
  outfile: "dist/extension.js",
  bundle: true,
  minify: true,
  platform: "node",
  target: "node20",
  format: "cjs",
  external: ["vscode"],
  metafile: true,
  logLevel: "warning",
});

const packages = new Set(
  Object.keys(metafile.inputs)
    .map((file) => file.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//)?.[1])
    .filter(Boolean),
);
const licences = [...packages].sort().map((dir) => {
  const { name, version } = JSON.parse(fs.readFileSync(`${dir}/package.json`, "utf8"));
  const file = fs.readdirSync(dir).find((f) => /^licen[cs]e/i.test(f));
  if (!file) throw new Error(`${name} has no licence file`);
  return `${name} ${version}\n\n${fs.readFileSync(`${dir}/${file}`, "utf8").trim()}\n`;
});
fs.writeFileSync("dist/licenses.txt", licences.join(`\n${"-".repeat(80)}\n\n`));
