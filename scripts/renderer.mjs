import { build } from "esbuild";
import { resolve } from "node:path";
import { unlink } from "node:fs/promises";
import { pathToFileURL } from "node:url";

// Compile only guest views. Never initialise the database or use a live session at build time.
export async function guestRenderer() {
  const outfile = resolve(`.guest-${process.pid}.mjs`);
  await build({
    entryPoints: ["scripts/guest.jsx"], platform: "node", format: "esm", bundle: true,
    packages: "external", alias: { "@": resolve("src") }, jsx: "automatic", outfile,
    plugins: [{
      name: "guest-only",
      setup(build) {
        build.onResolve({filter: /\/(AuthContext|base44Client)(\.jsx?)?$/}, args => ({ path: args.path, namespace: "guest" }));
        build.onLoad({filter: /.*/, namespace: "guest"}, () => ({
          contents: "export const useAuth = () => ({user:null,isLoadingAuth:false}); export const base44 = {};"
        }));
      }
    }]
  });
  try { return (await import(pathToFileURL(outfile).href)).render; }
  finally { await unlink(outfile); }
}
