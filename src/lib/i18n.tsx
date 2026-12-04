"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export const en = {
  heroTitle: "Find food near you.",
  heroSub: "Restaurants around you, with their dishes and prices, in one search.",
  searchPlaceholder: "Search a dish or restaurant, e.g. Doro wat",
  nearTitle: "See what’s around you",
  nearHelp: "Allow location to sort and filter by distance. Your position stays on your phone.",
  nearMe: "Near me",
  gettingLocation: "Finding your location…",
  locatingFailed: "We couldn’t get your location. Allow location access and try again.",
  nearOn: "Showing places near you",
  clear: "Clear",
  anyDistance: "Any distance",
  restaurantsTitle: "Restaurants",
  dishesTitle: "Dishes",
  within: "within {d}",
  sortPrice: "Lowest price",
  sortNearest: "Nearest",
  hideSoldOut: "Hide sold out",
  priceFrom: "From",
  priceTo: "Up to",
  tag_fasting: "Fasting",
  tag_vegetarian: "Vegetarian",
  tag_spicy: "Spicy",
  tag_popular: "Popular",
  seeMenu: "See full menu",
  directions: "Directions",
  call: "Call",
  away: "{d} away",
  lowestPrice: "Lowest price",
  soldOut: "Sold out",
  matching: "{n} matching dishes",
  dishCount: "{n} dishes on the menu",
  showMore: "Show more",
  loadError: "We couldn’t load the list. Try again in a moment.",
  retry: "Try again",
  noRestaurants: "No restaurants match. Try another search or remove a filter.",
  noNearby: "No restaurants within {d}. Try a wider distance.",
  noDishes: "No dishes match. Try another name or remove a filter.",
  ownerCta: "Own a restaurant? Put your menu on MenuQR.",
  close: "Close",
} as const;

export type Key = keyof typeof en;

export const am: Record<Key, string> = {
  heroTitle: "በአቅራቢያዎ ምግብ ያግኙ።",
  heroSub: "በአቅራቢያዎ ያሉ ምግብ ቤቶች፣ ከምግቦቻቸውና ከዋጋቸው ጋር፣ በአንድ ፍለጋ።",
  searchPlaceholder: "ምግብ ወይም ምግብ ቤት ይፈልጉ፣ ለምሳሌ ዶሮ ወጥ",
  nearTitle: "በአቅራቢያዎ ያለውን ይመልከቱ",
  nearHelp: "በርቀት ለመደርደርና ለማጣራት ቦታዎን ይፍቀዱ። ቦታዎ በስልክዎ ላይ ብቻ ይቆያል።",
  nearMe: "በአቅራቢያዬ",
  gettingLocation: "ቦታዎን በመፈለግ ላይ…",
  locatingFailed: "ቦታዎን ማግኘት አልተቻለም። የቦታ መዳረሻን ፈቅደው እንደገና ይሞክሩ።",
  nearOn: "በአቅራቢያዎ ያሉ ቦታዎች ይታያሉ",
  clear: "አጽዳ",
  anyDistance: "ማንኛውም ርቀት",
  restaurantsTitle: "ምግብ ቤቶች",
  dishesTitle: "ምግቦች",
  within: "በ{d} ውስጥ",
  sortPrice: "ዝቅተኛ ዋጋ",
  sortNearest: "በጣም ቅርብ",
  hideSoldOut: "ያለቁትን ደብቅ",
  priceFrom: "ከ",
  priceTo: "እስከ",
  tag_fasting: "ጾም",
  tag_vegetarian: "ቬጀቴሪያን",
  tag_spicy: "ቅመም",
  tag_popular: "ተወዳጅ",
  seeMenu: "ሙሉ ምናሌ ይመልከቱ",
  directions: "አቅጣጫ",
  call: "ደውል",
  away: "{d} ርቀት",
  lowestPrice: "ዝቅተኛ ዋጋ",
  soldOut: "አልቋል",
  matching: "{n} የሚመሳሰሉ ምግቦች",
  dishCount: "{n} ምግቦች በምናሌ ውስጥ",
  showMore: "ተጨማሪ አሳይ",
  loadError: "ዝርዝሩን መጫን አልተቻለም። ትንሽ ቆይተው እንደገና ይሞክሩ።",
  retry: "እንደገና ሞክር",
  noRestaurants: "የሚመሳሰል ምግብ ቤት የለም። ሌላ ፍለጋ ይሞክሩ ወይም ማጣሪያ ያስወግዱ።",
  noNearby: "በ{d} ውስጥ ምግብ ቤት የለም። ሰፋ ያለ ርቀት ይሞክሩ።",
  noDishes: "የሚመሳሰል ምግብ የለም። ሌላ ስም ይሞክሩ ወይም ማጣሪያ ያስወግዱ።",
  ownerCta: "የምግብ ቤት ባለቤት ነዎት? ምናሌዎን በMenuQR ላይ ያስቀምጡ።",
  close: "ዝጋ",
};

type Lang = "en" | "am";

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: "en", setLang: () => {} });

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("mq_lang");
      if (saved === "am" || saved === "en") setLangState(saved);
      else if (navigator.language?.toLowerCase().startsWith("am")) setLangState("am");
    } catch {
      /* storage blocked */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem("mq_lang", l);
    } catch {
      /* storage blocked */
    }
  }, []);

  const value = useMemo(() => ({ lang, setLang }), [lang, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useT() {
  const { lang, setLang } = useContext(Ctx);

  const t = (key: Key, vars?: Record<string, string | number>) => {
    let s = (lang === "am" ? am : en)[key] as string;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
    return s;
  };

  /** Shows the Amharic text when the language is Amharic and it exists, else the English one. */
  const pick = (english: string, amharic?: string) =>
    lang === "am" ? amharic?.trim() || english : english?.trim() || amharic || "";

  return { t, lang, setLang, pick };
}
