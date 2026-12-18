"use client";

import { useMemo, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { DEFAULT_LANG, LANG_NAMES, LANGS, TEXT, formatters, type Formatters, type Lang, type Text } from "../i18n";

const STORAGE_KEY = "nuhabit.investor.lang";
const CHANGE_EVENT = "nuhabit:investor-lang";

function readLang(): Lang {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "en" ? "en" : DEFAULT_LANG;
  } catch {
    return DEFAULT_LANG;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** Simpan pilihan bahasa di perangkat ini dan kabari semua halaman investor yang terbuka. */
export function setLang(lang: Lang) {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Penyimpanan diblokir: pilihan tetap berlaku sampai halaman dimuat ulang.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Bahasa portal investor; server selalu merender bahasa Indonesia. */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, readLang, () => DEFAULT_LANG);
}

/** Bahasa aktif dengan teks dan pemformat angka serta tanggalnya. */
export function useText(): { lang: Lang; t: Text; f: Formatters } {
  const lang = useLang();
  return useMemo(() => ({ lang, t: TEXT[lang], f: formatters(lang) }), [lang]);
}

/** Pengalih bahasa di kepala halaman investor. */
export function LanguageSwitch() {
  const { lang, t } = useText();
  return (
    <div role="group" aria-label={t.language} className="flex items-center gap-1">
      {LANGS.map((code) => (
        <Button
          key={code}
          size="sm"
          variant={code === lang ? "default" : "outline"}
          aria-pressed={code === lang}
          aria-label={LANG_NAMES[code]}
          lang={code}
          onClick={() => setLang(code)}
        >
          {code.toUpperCase()}
        </Button>
      ))}
    </div>
  );
}
