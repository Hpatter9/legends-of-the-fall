// Pictures are bundled as data URLs (esbuild's `dataurl` loader).
declare module '*.png' {
  const url: string;
  export default url;
}
declare module '*.webp' {
  const url: string;
  export default url;
}

declare const __GAME_VERSION__: string;
/** The tactics whose painted icon is in the build (`build.mjs`: ui/tactics/<id>.png); none until they are drawn. */
declare const __TACTIC_ART__: string[];
/** The usual board's size as "8x11", set by the build (`node build.mjs --board 7x9`); the sim reads it with `typeof` so tests, which do not define it, get the default. */
declare const __BOARD__: string | undefined;
/** The store this build is for (`node build.mjs --store play`), or '' for the web page and the GitHub release's app; read with `typeof`, as `__BOARD__` is. */
declare const __STORE__: string | undefined;
/** IAP (docs/notes/iap.md): RevenueCat's public Android SDK key, from `REVENUECAT_ANDROID_KEY` at build time, in the Play build only ('' in every other
 *  build, and in the tests). Never committed: the workflow passes it from a GitHub secret. */
declare const __RC_KEY__: string | undefined;
declare const __KING_ART__: Record<string, string>;
/** LONG-ROAD 2: the road map's paintings landed (names under `ui/long-road/`, `roadMapRules.ts` `ROAD_ART`). */
declare const __ROAD_ART__: string[] | undefined;
/** FIX-FIRST-HOUR: RAVENS stage 4's paintings the build found in src/art/ravens/ (names without .webp, served as `ravens/<name>.webp`). */
declare const __RAVEN_ART__: string[] | undefined;
/** EIDOLON-FILM-WIRE: the Eidolon chains' films the build found in src/films/ (names without .mp4). */
declare const __FILMS__: string[] | undefined;
/** FILM-WIRE-2: the rulers whose own cut of the ending the build copied (src/films/ending/, the web build only, not kept offline). */
declare const __ENDING_CUTS__: string[] | undefined;
