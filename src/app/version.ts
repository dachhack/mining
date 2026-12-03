// The game's name and the version shown next to it.
//
// The version is the engine's (the rules), then the build number when there
// is one. A screen-only change does not move the engine's version, so the
// build number is what tells two phone builds apart: the Android preview
// workflow passes its run number in as VITE_BUILD. (Vite copies environment
// variables whose names start with VITE_ into `import.meta.env` at build
// time; a local build has none, and shows the engine's version alone.)
import { ENGINE_VERSION } from '../engine';

export const GAME_TITLE = 'Cosy Miner';

/** "v0.32.0 · 412" in a numbered build, "v0.32.0" otherwise. */
export function versionText(build: string | undefined): string {
  const number = (build ?? '').trim();
  return number === '' ? `v${ENGINE_VERSION}` : `v${ENGINE_VERSION} · ${number}`;
}

export const GAME_VERSION = versionText(import.meta.env['VITE_BUILD'] as string | undefined);
