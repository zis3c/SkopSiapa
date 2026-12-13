import { version } from "../../package.json";

/**
 * One line console signature shown once when Inspect Element opens.
 * Same idea as the JomSubuh console banner, kept minimal.
 */
export function logConsoleBanner(): void {
  if (typeof console === "undefined" || typeof window === "undefined") return;
  const w = window as Window & { __skopsiapaBannerLogged?: boolean };
  if (w.__skopsiapaBannerLogged) return;
  w.__skopsiapaBannerLogged = true;

  console.log(
    `%cSkopSiapa%cv${version} · github.com/zis3c/SkopSiapa · official role scopes only`,
    "font-weight:700;color:#e2a647",
    "color:#9d998f;font-size:11px;font-family:ui-monospace,Monaco,monospace",
  );
}
