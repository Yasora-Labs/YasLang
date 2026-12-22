// Electron's main process doesn't strip TypeScript types by itself, so the desktop code loads
// through the same hook bin/etude.js uses for installs under node_modules.
import { registerHooks, stripTypeScriptTypes } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = new URL("./", import.meta.url).href;

const emit = process.emitWarning;
process.emitWarning = (w, ...rest) => (String(w?.message ?? w).includes("stripTypeScriptTypes") ? undefined : emit.call(process, w, ...rest));
registerHooks({
  load(url, context, next) {
    if (url.startsWith(here) && url.endsWith(".ts")) {
      const code = readFileSync(fileURLToPath(url), "utf8");
      return { format: "module", source: stripTypeScriptTypes(code, { mode: "strip" }), shortCircuit: true };
    }
    return next(url, context);
  },
});

const { homedir } = await import("node:os");
const { join } = await import("node:path");
const { existsSync, cpSync, renameSync, rmSync } = await import("node:fs");
// This Mac's existing collection if there is one, else the app's own, filled once from the copy shipped inside it.
const earlier = join(homedir(), "Downloads/Rich_V3_Check/Study_Home_Final");
const support =
  process.platform === "win32" ? process.env.APPDATA
  : process.platform === "darwin" ? join(homedir(), "Library/Application Support")
  : process.env.XDG_DATA_HOME || join(homedir(), ".local/share");
// An install from before the rename keeps using its collection where it is.
const renamed = join(support, "YasLang", "collection");
const home = [earlier, renamed].find((dir) => existsSync(join(dir, "etude.db"))) ?? join(support, "YasMemora", "collection");
const db = join(home, "etude.db");
const seed = join(process.resourcesPath, "collection");
if (!existsSync(db) && existsSync(join(seed, "etude.db"))) {
  const partial = home + ".partial";
  rmSync(partial, { recursive: true, force: true });
  cpSync(seed, partial, { recursive: true });
  rmSync(home, { recursive: true, force: true });
  renameSync(partial, home);
}
process.env.ETUDE_HOME = home;
process.env.ETUDE_DB = db;
process.env.ETUDE_PORT = "4627";
// YasMemora sends no usage or error reports, as in the Android and web builds.
process.env.ETUDE_TELEMETRY = "0";
await import("./app.ts");
