// build.mjs - production build entrypoint (`npm run build`).
//
// Equivalent to `vite build`, with one local-only accommodation: adapter-vercel
// creates a directory symlink per route so function logs show the real route
// instead of the internal catchall. Creating symlinks on Windows requires
// Developer Mode or an elevated shell (EPERM otherwise), and this repo must
// build on a plain Windows checkout; a directory junction is the same thing
// without that privilege. The fallback only runs after a real symlink fails,
// so Linux and CI keep the adapter's exact behaviour.
import fs from "node:fs";
import path from "node:path";
import { build } from "vite";
import { verifyVercelOutput } from "./verify-vercel-output.mjs";

if (process.platform === "win32") {
  const symlinkSync = fs.symlinkSync;
  fs.symlinkSync = (target, pathName, type) => {
    try {
      return symlinkSync(target, pathName, type);
    } catch (error) {
      if (error.code !== "EPERM" || type) throw error;
      const absolute = path.isAbsolute(target) ? target : path.resolve(path.dirname(pathName), target);
      return symlinkSync(absolute, pathName, "junction");
    }
  };
}

await build();

// The build is only done when the API surface survived it: the cron route and
// its three siblings must be real functions in the output (107).
verifyVercelOutput();
