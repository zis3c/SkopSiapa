export type Lang = "en" | "ms";

export const LANG_KEY = "skopsiapa_lang";

export function loadLang(): Lang {
  try {
    return localStorage.getItem(LANG_KEY) === "ms" ? "ms" : "en";
  } catch {
    return "en";
  }
}

export function saveLang(lang: Lang): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // storage blocked
  }
}

export function t(lang: Lang, en: string, ms: string): string {
  return lang === "ms" ? ms : en;
}
