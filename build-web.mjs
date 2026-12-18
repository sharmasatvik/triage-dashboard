import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

/** Runs `command` with positional `args` and stops the frontend build if the subprocess fails. */
function run(command, ...args) {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
if (!existsSync("node_modules/@angular/compiler-cli")) {
  const npm =
    process.env.npm_execpath ||
    (existsSync(".tools/package/bin/npm-cli.js")
      ? ".tools/package/bin/npm-cli.js"
      : null);
  if (npm) run(process.execPath, npm, "ci");
  else if (process.platform === "win32") run("cmd.exe", "/c", "npm ci");
  else run("npm", "ci");
}
run(
  process.execPath,
  "node_modules/@angular/compiler-cli/bundles/src/bin/ngc.js",
  "-p",
  "tsconfig.json",
);
const { build } = await import("esbuild");
const { transformAsync } = await import("@babel/core");
const { default: linker } = await import("@angular/compiler-cli/linker/babel");
const angular = {
  name: "angular",

  /** Registers a loader on the esbuild `builder` to link partially compiled Angular modules before bundling. */
  setup(builder) {
    builder.onLoad({ filter: /\.mjs$/ }, async ({ path }) => {
      const source = readFileSync(path, "utf8");
      if (!source.includes("ɵɵngDeclare")) return;
      const result = await transformAsync(source, {
        filename: path,
        plugins: [linker],
        babelrc: false,
        configFile: false,
      });
      return { contents: result.code };
    });
  },
};
await build({
  entryPoints: ["target/angular/main.js"],
  outfile: "target/classes/static/app.js",
  bundle: true,
  minify: true,
  plugins: [angular],
  define: { ngDevMode: "false" },
});
const icons =
  "activity layout-dashboard database layers calendar-days chevron-down arrow-right-left triangle-alert dollar-sign trending-up arrow-right search bell file-text image globe credit-card key-round book-open chevron-right x shield-check arrow-down arrow-up chart-no-axes-combined check circle-alert".split(
    " ",
  );
const sprite = icons
  .map((id) => {
    const svg = readFileSync(
      "node_modules/lucide-static/icons/" + id + ".svg",
      "utf8",
    );
    return (
      '<symbol viewBox="0 0 24 24" id="' +
      id +
      '">' +
      svg.split(/<svg[^>]*>/)[1].split("</svg>")[0] +
      "</symbol>"
    );
  })
  .join("");
writeFileSync(
  "target/classes/static/index.html",
  readFileSync("src/main/webapp/index.html", "utf8").replace(
    "<!--icons-->",
    sprite,
  ),
);
const font = readFileSync(
  "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
);
writeFileSync(
  "target/classes/static/style.css",
  readFileSync("src/main/webapp/styles/styles.css", "utf8").replace(
    "FONT_DATA",
    font.toString("base64"),
  ),
);

