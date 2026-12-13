import { version } from "../../package.json";

const MONO = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

/**
 * Styled console signature printed once when Inspect Element opens.
 * Three chips in the FYP style, brand colors, no extra noise.
 */
export function logConsoleBanner(): void {
  if (typeof console === "undefined" || typeof window === "undefined") return;
  const w = window as Window & { __skopsiapaBannerLogged?: boolean };
  if (w.__skopsiapaBannerLogged) return;
  w.__skopsiapaBannerLogged = true;

  const brand = `background:#e2a647;color:#1c1b19;font-weight:800;font-size:11px;padding:3px 8px;border-radius:4px 0 0 4px;font-family:${MONO};`;
  const label = `background:#1f1e1b;color:#e2a647;font-weight:600;font-size:11px;padding:3px 8px;border:1px solid rgba(226,166,71,0.3);border-left:none;font-family:${MONO};`;
  const meta = `background:#2b2a27;color:#c9c6be;font-weight:600;font-size:11px;padding:3px 8px;border:1px solid rgba(148,163,184,0.25);border-left:none;border-radius:0 4px 4px 0;font-family:${MONO};`;

  console.log(
    `%cSkopSiapa%cTASK ROUTING FOR STEM USAS%cv${version} | skopsiapa.zis3c.dev`,
    brand,
    label,
    meta,
  );
}
