import { doc, increment, setDoc } from "firebase/firestore";
import { db } from "./firebase";

export type Counter = "nearby" | "searches" | "menus" | "directions" | "calls";

// Days follow Addis Ababa time, so "today" matches what the admin sees.
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Addis_Ababa" }).format(new Date());

/** True the first time this device does `key` today. Counts stay "per device, per day". */
function firstTimeToday(key: string, day: string): boolean {
  try {
    if (localStorage.getItem(key) === day) return false;
    localStorage.setItem(key, day);
    return true;
  } catch {
    return false; // storage blocked: don't risk inflating the numbers
  }
}

function write(day: string, counters: Record<string, number>) {
  const data: Record<string, unknown> = { day, lastAt: Date.now() };
  for (const [key, n] of Object.entries(counters)) data[key] = increment(n);
  return setDoc(doc(db(), "finderStats", day), data, { merge: true }).catch(() => {});
}

/** Once per browser session: +1 visit, and +1 visitor the first time this device shows up today. */
export function trackVisit() {
  try {
    if (sessionStorage.getItem("mq_session")) return;
    sessionStorage.setItem("mq_session", "1");
  } catch {
    return;
  }
  const day = today();
  void write(day, { visits: 1, visitors: firstTimeToday("mq_seen", day) ? 1 : 0 });
}

/** +1 for a feature, at most once per device per day. */
export function trackUse(counter: Counter) {
  const day = today();
  if (!firstTimeToday(`mq_used_${counter}`, day)) return;
  void write(day, { [counter]: 1 });
}
