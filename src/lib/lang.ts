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

const MS_WORDS = new Set(
  "sapa sape siapa apa mana bila kenapa nape knp tak takde xde dah dh belum dengan dgn untuk utk yang yg dan atau dalam dlm pada kat ke dari daripada ni tu ini itu aku kau korang kita kami diorang dia saya awak boleh blh nak nk kene kena kenal urus uruskan buat tugas kerja kertas surat jemputan persatuan ahli gerai jualan bayar wang duit kewangan mesyuarat minit laporan penajaan aktiviti logistik pendaftaran acara majlis protokol kalau ada sakit jaga sebab sbb kot lah la juga camne camna macam mcm tengah tgh sangat sgt semua sume pengerusi bendahari setiausaha timbalan aktiviti".split(
    " ",
  ),
);

export function detectLang(text: string): Lang {
  const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
  for (const word of words) {
    if (MS_WORDS.has(word)) return "ms";
  }
  return "en";
}
