"use client";

import { Loader2, LocateFixed, MapPin, Navigation, Phone, Search, UtensilsCrossed, X } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { distanceKm, formatDistance, type Point } from "@/lib/geo";
import { am, en, useT } from "@/lib/i18n";
import { trackUse, trackVisit } from "@/lib/track";
import type { FDish, FRestaurant } from "@/lib/types";

const MENU_URL = ("https://bestethiopiafood.vercel.app").replace(/\/$/, "");
const RADII = [1, 3, 5, 10];
const TAGS = ["fasting", "vegetarian", "spicy"] as const;
type Tag = (typeof TAGS)[number];
const PAGE = 30;

type Tab = "restaurants" | "dishes";
type Sort = "price" | "near";
type Located = FRestaurant & { km?: number };
type Filters = { hideSold: boolean; tags: Tag[]; min?: number; max?: number };
interface Data {
  restaurants: FRestaurant[];
  dishes: FDish[];
}

/* ---------- small pure helpers ---------- */

const parseNum = (s: string) => {
  const n = Number(s.trim().replace(",", "."));
  return s.trim() !== "" && Number.isFinite(n) && n >= 0 ? n : undefined;
};
const hit = (words: string[], hay: string) => words.every((w) => hay.includes(w));
const tagWords = (tags: string[]) =>
  tags.flatMap((tag) => [(en as Record<string, string>)[`tag_${tag}`], (am as Record<string, string>)[`tag_${tag}`]]);
const dishHay = (d: FDish) => [d.name, d.nameAm, ...tagWords(d.tags)].filter(Boolean).join(" ").toLowerCase();
const restHay = (r: FRestaurant) =>
  [r.name, r.nameAm, r.location, r.description, r.descriptionAm].filter(Boolean).join(" ").toLowerCase();
const dishPasses = (d: FDish, f: Filters) =>
  (!f.hideSold || d.available) &&
  f.tags.every((tag) => d.tags.includes(tag)) &&
  (f.min === undefined || d.price >= f.min) &&
  (f.max === undefined || d.price <= f.max);
const money = (n: number, currency: string, lang: string) =>
  `${currency} ${new Intl.NumberFormat(lang === "am" ? "am-ET" : "en-US").format(n)}`;
const mapsHref = (r: FRestaurant) =>
  r.lat !== undefined && r.lng !== undefined
    ? `https://www.google.com/maps/dir/?api=1&destination=${r.lat},${r.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(r.location)}`;
const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
const menuHref = (r: FRestaurant) => `${MENU_URL}/r/${r.username}`;

/* ---------- small UI pieces ---------- */

function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="grid size-9 grid-cols-2 gap-1 rounded-full bg-turmeric p-2" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="rounded-[3px] bg-ink" />
        ))}
      </span>
      <span className="font-display text-xl">MenuQR</span>
    </span>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors ${
        active ? "bg-ink text-paper" : "bg-white text-ink ring-1 ring-mist hover:bg-ink/5"
      }`}
    >
      {children}
    </button>
  );
}

/** Compact pill for the distance row. */
function RadiusChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`h-9 shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3.5 text-[13px] font-semibold transition-colors sm:h-10 sm:px-4 sm:text-sm ${
        active ? "bg-ink text-paper" : "bg-white text-ink ring-1 ring-mist hover:bg-ink/5"
      }`}
    >
      {children}
    </button>
  );
}

function TagPill({ tag }: { tag: string }) {
  const { t } = useT();
  const label = (en as Record<string, string>)[`tag_${tag}`] ? t(`tag_${tag}` as keyof typeof en) : tag;
  return (
    <span
      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        tag === "popular" ? "bg-ink text-paper" : "bg-turmeric-soft text-[#6b4a00]"
      }`}
    >
      {label}
    </span>
  );
}

const actionCls =
  "inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-sm font-bold transition-colors";

function RestaurantCard({ r, hits }: { r: Located; hits: number }) {
  const { t, pick } = useT();
  const desc = pick(r.description ?? "", r.descriptionAm);
  return (
    <li className="rounded-3xl border border-mist bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-xl leading-snug">{pick(r.name, r.nameAm)}</h3>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
            <MapPin size={14} aria-hidden="true" className="shrink-0" />
            <span className="truncate">{r.location}</span>
          </p>
        </div>
        {r.km !== undefined && (
          <span className="shrink-0 rounded-full bg-turmeric px-3 py-1 text-sm font-bold tabular-nums">
            {formatDistance(r.km)}
          </span>
        )}
      </div>
      {desc && <p className="mt-3 line-clamp-2 text-[15px] text-muted">{desc}</p>}
      <p className="mt-3 text-sm font-semibold text-leaf">
        {hits > 0 ? t("matching", { n: hits }) : t("dishCount", { n: r.dishCount })}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <a
          href={menuHref(r)}
          onClick={() => trackUse("menus")}
          className={`${actionCls} flex-1 bg-ink text-paper hover:bg-ink/90 sm:flex-none`}
        >
          {t("seeMenu")}
        </a>
        <a
          href={mapsHref(r)}
          target="_blank"
          rel="noreferrer"
          onClick={() => trackUse("directions")}
          className={`${actionCls} border border-ink/15 hover:bg-ink/5`}
        >
          <Navigation size={16} aria-hidden="true" />
          {t("directions")}
        </a>
        {r.phone && (
          <a
            href={telHref(r.phone)}
            onClick={() => trackUse("calls")}
            className={`${actionCls} bg-turmeric hover:brightness-95`}
          >
            <Phone size={16} aria-hidden="true" />
            {t("call")}
          </a>
        )}
      </div>
    </li>
  );
}

function DishRow({ d, r, lowest }: { d: FDish; r: Located; lowest: boolean }) {
  const { t, lang, pick } = useT();
  return (
    <li className={`p-4 sm:p-5 ${d.available ? "" : "opacity-60"}`}>
      <div className="flex items-start gap-4">
        {d.hasThumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/thumb/${d.uid}/${d.id}`}
            alt=""
            loading="lazy"
            className="size-16 shrink-0 rounded-full object-cover ring-1 ring-mist sm:size-20"
          />
        ) : (
          <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-leaf-soft text-leaf sm:size-20">
            <UtensilsCrossed size={24} aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-lg leading-snug">{pick(d.name, d.nameAm)}</h3>
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-sm font-bold tabular-nums ${
                d.available ? "bg-turmeric" : "bg-ink/10 text-ink/70"
              }`}
            >
              {money(d.price, r.currency, lang)}
            </span>
          </div>
          <p className="mt-0.5 text-[15px]">
            <a
              href={menuHref(r)}
              onClick={() => trackUse("menus")}
              className="font-semibold underline underline-offset-4"
            >
              {pick(r.name, r.nameAm)}
            </a>
            {r.km !== undefined && <span className="text-muted"> · {t("away", { d: formatDistance(r.km) })}</span>}
          </p>
          {(lowest || !d.available || d.tags.length > 0) && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {lowest && (
                <span className="rounded-full bg-leaf px-2.5 py-0.5 text-xs font-bold text-white">
                  {t("lowestPrice")}
                </span>
              )}
              {!d.available && (
                <span className="rounded-full bg-chili/10 px-2.5 py-0.5 text-xs font-semibold text-chili">
                  {t("soldOut")}
                </span>
              )}
              {d.tags.map((tag) => (
                <TagPill key={tag} tag={tag} />
              ))}
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={mapsHref(r)}
              target="_blank"
              rel="noreferrer"
              onClick={() => trackUse("directions")}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-ink/15 px-3.5 text-sm font-semibold hover:bg-ink/5"
            >
              <Navigation size={15} aria-hidden="true" />
              {t("directions")}
            </a>
            {r.phone && (
              <a
                href={telHref(r.phone)}
                onClick={() => trackUse("calls")}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-turmeric px-3.5 text-sm font-bold hover:brightness-95"
              >
                <Phone size={15} aria-hidden="true" />
                {t("call")}
              </a>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

function Skeleton() {
  return (
    <div className="space-y-3" aria-busy="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-36 animate-pulse rounded-3xl bg-ink/5" />
      ))}
    </div>
  );
}

/* ---------- the page ---------- */

export default function Finder({ initial = null }: { initial?: Data | null }) {
  const { t, lang, setLang } = useT();

  const [data, setData] = useState<Data | null>(initial);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const [q, setQ] = useState("");
  const [tab, setTab] = useState<Tab>("restaurants");
  const [sort, setSort] = useState<Sort>("price");
  const [coords, setCoords] = useState<Point | null>(null);
  const [loc, setLoc] = useState<"idle" | "loading" | "on" | "denied">("idle");
  const [radius, setRadius] = useState<number | null>(null);
  const [tags, setTags] = useState<Tag[]>([]);
  const [hideSold, setHideSold] = useState(false);
  const [minV, setMinV] = useState("");
  const [maxV, setMaxV] = useState("");
  const [shown, setShown] = useState(PAGE);

  // Count this visit.
  useEffect(() => {
    trackVisit();
  }, []);

  // Load every approved restaurant and dish (cached on the server for a few minutes).
  useEffect(() => {
    if (attempt === 0 && initial) return; // already loaded on the server
    let alive = true;
    setFailed(false);
    fetch("/api/finder")
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<Data>;
      })
      .then((d) => alive && setData(d))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [attempt, initial]);

  // Count people who actually search, not every keystroke.
  useEffect(() => {
    if (q.trim().length < 2) return;
    const id = setTimeout(() => trackUse("searches"), 1500);
    return () => clearTimeout(id);
  }, [q]);

  useEffect(() => {
    setShown(PAGE);
  }, [q, tab, sort, radius, tags, hideSold, minV, maxV]);

  const words = useMemo(() => q.trim().toLowerCase().split(/\s+/).filter(Boolean), [q]);
  const minN = parseNum(minV);
  const maxN = parseNum(maxV);
  const filters = useMemo<Filters>(() => ({ hideSold, tags, min: minN, max: maxN }), [hideSold, tags, minN, maxN]);
  const filtersOn = hideSold || tags.length > 0 || minN !== undefined || maxN !== undefined;

  const located = useMemo<Located[]>(
    () =>
      (data?.restaurants ?? []).map((r) => ({
        ...r,
        km:
          coords && r.lat !== undefined && r.lng !== undefined
            ? distanceKm(coords, { lat: r.lat, lng: r.lng })
            : undefined,
      })),
    [data, coords],
  );
  const byUid = useMemo(() => new Map(located.map((r) => [r.uid, r] as const)), [located]);

  const restaurants = useMemo(() => {
    const dishesByRestaurant = new Map<string, FDish[]>();
    for (const d of data?.dishes ?? []) {
      if (!dishPasses(d, filters)) continue;
      const list = dishesByRestaurant.get(d.uid);
      if (list) list.push(d);
      else dishesByRestaurant.set(d.uid, [d]);
    }

    const out: (Located & { hits: number })[] = [];
    for (const r of located) {
      if (radius !== null && (r.km === undefined || r.km > radius)) continue;
      const base = dishesByRestaurant.get(r.uid) ?? [];
      const textual = words.length ? base.filter((d) => hit(words, dishHay(d))) : base;
      const nameHit = words.length === 0 || hit(words, restHay(r));
      if (words.length > 0 && !nameHit && textual.length === 0) continue;
      if (filtersOn) {
        const pool = words.length > 0 && !nameHit ? textual : base;
        if (pool.length === 0) continue;
      }
      out.push({ ...r, hits: words.length > 0 ? textual.length : 0 });
    }

    return out.sort((a, b) =>
      coords ? (a.km ?? Infinity) - (b.km ?? Infinity) || a.name.localeCompare(b.name) : a.name.localeCompare(b.name),
    );
  }, [data, located, radius, words, filters, filtersOn, coords]);

  const dishes = useMemo(() => {
    const list = (data?.dishes ?? []).filter((d) => {
      const r = byUid.get(d.uid);
      if (!r) return false;
      if (radius !== null && (r.km === undefined || r.km > radius)) return false;
      return dishPasses(d, filters) && (words.length === 0 || hit(words, dishHay(d)));
    });
    const km = (d: FDish) => byUid.get(d.uid)?.km ?? Infinity;
    return list.sort((a, b) =>
      sort === "near" && coords
        ? km(a) - km(b) || a.price - b.price
        : a.price - b.price || a.name.localeCompare(b.name),
    );
  }, [data, byUid, radius, filters, words, sort, coords]);

  // When someone searches for a dish, mark the cheapest one (prices are only compared within one currency).
  const lowest = useMemo(() => {
    const out = new Set<string>();
    if (words.length === 0) return out;
    const min = new Map<string, number>();
    for (const d of dishes) {
      if (!d.available) continue;
      const cur = byUid.get(d.uid)?.currency ?? "ETB";
      min.set(cur, Math.min(min.get(cur) ?? Infinity, d.price));
    }
    for (const d of dishes) {
      const cur = byUid.get(d.uid)?.currency ?? "ETB";
      if (d.available && d.price === min.get(cur)) out.add(`${d.uid}/${d.id}`);
    }
    return out;
  }, [dishes, byUid, words.length]);

  function locate() {
    if (!("geolocation" in navigator)) return setLoc("denied");
    setLoc("loading");
    let best: GeolocationPosition | null = null;
    let watchId = 0;

    const finish = (pos: GeolocationPosition) => {
      navigator.geolocation.clearWatch(watchId);
      setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      setLoc("on");
      setSort("near");
      trackUse("nearby");
    };

    // Keep the most accurate GPS fix for up to 15 s; stop early once it is within 50 m.
    const timer = setTimeout(() => {
      if (best) finish(best);
      else {
        navigator.geolocation.clearWatch(watchId);
        setLoc("denied");
      }
    }, 15000);

    watchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (!best || pos.coords.accuracy < best.coords.accuracy) best = pos;
        if (pos.coords.accuracy <= 50) {
          clearTimeout(timer);
          finish(pos);
        }
      },
      () => {
        clearTimeout(timer);
        navigator.geolocation.clearWatch(watchId);
        setLoc("denied");
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
  }

  function clearLocation() {
    setCoords(null);
    setLoc("idle");
    setRadius(null);
    setSort("price");
  }

  const toggleTag = (tag: Tag) =>
    setTags((prev) => (prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]));

  const count = tab === "restaurants" ? restaurants.length : dishes.length;
  const withinText = radius !== null ? t("within", { d: formatDistance(radius) }) : "";

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <header className="bg-ink pb-16 text-paper">
        <div className="mx-auto max-w-3xl px-4 pt-4">
          <div className="flex items-center justify-between gap-3">
            <Logo />
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "am" : "en")}
              className="h-9 cursor-pointer whitespace-nowrap rounded-full border border-paper/25 px-4 text-sm font-semibold hover:bg-paper/10"
            >
              {lang === "en" ? "አማርኛ" : "English"}
            </button>
          </div>
          <h1 className="mt-8 font-display text-[2.1rem] leading-[1.2] sm:text-5xl">{t("heroTitle")}</h1>
          <p className="mt-3 max-w-md text-paper/75">{t("heroSub")}</p>
          <div className="relative mt-6">
            <Search
              size={20}
              aria-hidden="true"
              className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchPlaceholder")}
              className="h-14 w-full rounded-full bg-white pr-12 text-base text-ink placeholder:text-muted/60 focus:outline-none"
              style={{ paddingLeft: "3.25rem" }}
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                aria-label={t("close")}
                className="absolute right-3 top-1/2 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-ink/5"
              >
                <X size={18} />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Location card */}
      <div className="relative z-10 mx-auto -mt-10 max-w-3xl px-4">
        <section className="rounded-3xl border border-mist bg-white p-4 shadow-sm sm:p-5">
          {!coords ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-turmeric-soft">
                <LocateFixed size={21} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-snug">{t("nearTitle")}</p>
                <p className={`mt-0.5 text-sm ${loc === "denied" ? "text-chili" : "text-muted"}`} aria-live="polite">
                  {loc === "denied" ? t("locatingFailed") : loc === "loading" ? t("gettingLocation") : t("nearHelp")}
                </p>
              </div>
              </div>
              <button
                type="button"
                onClick={locate}
                disabled={loc === "loading"}
                aria-label={loc === "loading" ? t("gettingLocation") : t("nearMe")}
                className="inline-flex h-11 w-full shrink-0 sm:w-28 cursor-pointer items-center justify-center whitespace-nowrap rounded-full bg-turmeric px-3 text-sm font-bold hover:brightness-95 disabled:cursor-wait disabled:opacity-60"
              >
                {loc === "loading" ? <Loader2 size={20} className="animate-spin" aria-hidden="true" /> : t("nearMe")}
              </button>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-2 font-semibold">
                  <span className="size-2.5 rounded-full bg-leaf" aria-hidden="true" />
                  {t("nearOn")}
                </p>
                <button
                  type="button"
                  onClick={clearLocation}
                  className="cursor-pointer text-sm font-semibold underline underline-offset-4"
                >
                  {t("clear")}
                </button>
              </div>
              {/* Scrolls sideways with the scrollbar hidden. The ring-1 outlines need a little padding so the box doesn't clip them. */}
              <div className="mt-3 flex gap-2 overflow-x-auto px-0.5 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <RadiusChip active={radius === null} onClick={() => setRadius(null)}>
                  {t("anyDistance")}
                </RadiusChip>
                {RADII.map((km) => (
                  <RadiusChip key={km} active={radius === km} onClick={() => setRadius(km)}>
                    {km} km
                  </RadiusChip>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Tabs and filters */}
      <div className="sticky top-0 z-20 mt-4 border-b border-mist bg-paper/95 backdrop-blur">
        <div className="mx-auto max-w-3xl px-4 pt-3">
          <div role="tablist" className="grid grid-cols-2 gap-1 rounded-full bg-white p-1 ring-1 ring-mist">
            {(["restaurants", "dishes"] as const).map((k) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={tab === k}
                onClick={() => setTab(k)}
                className={`flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full text-sm font-semibold transition-colors ${
                  tab === k ? "bg-ink text-paper" : "text-ink hover:bg-ink/5"
                }`}
              >
                {k === "restaurants" ? t("restaurantsTitle") : t("dishesTitle")}
                <span
                  className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                    tab === k ? "bg-paper/20" : "bg-ink/10"
                  }`}
                >
                  {data ? (k === "restaurants" ? restaurants.length : dishes.length) : "…"}
                </span>
              </button>
            ))}
          </div>

          <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-3">
            {tab === "dishes" && (
              <>
                <Chip active={sort === "price"} onClick={() => setSort("price")}>
                  {t("sortPrice")}
                </Chip>
                <Chip active={sort === "near"} onClick={() => (coords ? setSort("near") : locate())}>
                  <LocateFixed size={15} aria-hidden="true" />
                  {t("sortNearest")}
                </Chip>
                <span className="mx-1 w-px shrink-0 bg-mist" aria-hidden="true" />
              </>
            )}
            {TAGS.map((tag) => (
              <Chip key={tag} active={tags.includes(tag)} onClick={() => toggleTag(tag)}>
                {t(`tag_${tag}`)}
              </Chip>
            ))}
            <Chip active={hideSold} onClick={() => setHideSold((v) => !v)}>
              {t("hideSoldOut")}
            </Chip>
          </div>

          {tab === "dishes" && (
            <div className="flex items-center gap-2 pb-3">
              <input
                type="number"
                inputMode="decimal"
                min={0}
                value={minV}
                onChange={(e) => setMinV(e.target.value)}
                placeholder={t("priceFrom")}
                aria-label={t("priceFrom")}
                className="h-10 w-full min-w-0 rounded-full border border-mist bg-white px-4 text-sm focus:border-leaf focus:outline-none sm:w-32"
              />
              <span aria-hidden="true" className="text-muted">
                –
              </span>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                value={maxV}
                onChange={(e) => setMaxV(e.target.value)}
                placeholder={t("priceTo")}
                aria-label={t("priceTo")}
                className="h-10 w-full min-w-0 rounded-full border border-mist bg-white px-4 text-sm focus:border-leaf focus:outline-none sm:w-32"
              />
            </div>
          )}
        </div>
      </div>

      {/* Results */}
      <main className="mx-auto max-w-3xl px-4 pb-16 pt-6">
        {failed ? (
          <div className="rounded-3xl border border-mist bg-white p-8 text-center">
            <p className="text-muted">{t("loadError")}</p>
            <button
              type="button"
              onClick={() => setAttempt((n) => n + 1)}
              className="mt-4 h-11 cursor-pointer rounded-full bg-ink px-6 text-sm font-bold text-paper"
            >
              {t("retry")}
            </button>
          </div>
        ) : !data ? (
          <Skeleton />
        ) : (
          <>
            <div className="mb-4 flex items-baseline gap-3">
              <span className="font-display text-4xl leading-none tabular-nums">{count}</span>
              <span className="text-muted">
                {tab === "restaurants" ? t("restaurantsTitle") : t("dishesTitle")}
                {withinText && ` ${withinText}`}
              </span>
            </div>

            {tab === "restaurants" ? (
              restaurants.length === 0 ? (
                <p className="py-16 text-center text-muted">
                  {radius !== null ? t("noNearby", { d: formatDistance(radius) }) : t("noRestaurants")}
                </p>
              ) : (
                <ul className="space-y-3">
                  {restaurants.slice(0, shown).map((r) => (
                    <RestaurantCard key={r.uid} r={r} hits={r.hits} />
                  ))}
                </ul>
              )
            ) : dishes.length === 0 ? (
              <p className="py-16 text-center text-muted">
                {radius !== null ? t("noNearby", { d: formatDistance(radius) }) : t("noDishes")}
              </p>
            ) : (
              <ul className="divide-y divide-mist rounded-3xl border border-mist bg-white">
                {dishes.slice(0, shown).map((d) => (
                  <DishRow
                    key={`${d.uid}/${d.id}`}
                    d={d}
                    r={byUid.get(d.uid)!}
                    lowest={lowest.has(`${d.uid}/${d.id}`)}
                  />
                ))}
              </ul>
            )}

            {count > shown && (
              <button
                type="button"
                onClick={() => setShown((n) => n + PAGE)}
                className="mx-auto mt-6 block h-11 cursor-pointer rounded-full border border-ink/15 bg-white px-7 text-sm font-bold hover:bg-ink/5"
              >
                {t("showMore")}
              </button>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-mist py-6 text-center text-sm text-muted">
        <a href={`${MENU_URL}/register`} className="font-semibold hover:text-ink">
          {t("ownerCta")}
        </a>
      </footer>
    </div>
  );
}