import "server-only";

type Value = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  nullValue?: null;
  timestampValue?: string;
  arrayValue?: { values?: Value[] };
  mapValue?: { fields?: Record<string, Value> };
};

export interface RawDoc {
  name: string;
  fields?: Record<string, Value>;
}

export function decode(v: Value): unknown {
  if (v.stringValue !== undefined) return v.stringValue;
  if (v.integerValue !== undefined) return Number(v.integerValue);
  if (v.doubleValue !== undefined) return v.doubleValue;
  if (v.booleanValue !== undefined) return v.booleanValue;
  if (v.timestampValue !== undefined) return v.timestampValue;
  if (v.arrayValue) return (v.arrayValue.values ?? []).map(decode);
  if (v.mapValue) return decodeFields(v.mapValue.fields);
  return null;
}

export function decodeFields(fields?: Record<string, Value>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields ?? {})) out[k] = decode(v);
  return out;
}

const ROOT = `https://firestore.googleapis.com/v1/projects/${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}/databases/(default)/documents`;
const KEY = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;

/** Runs a structured query. Your Firestore rules apply, since no credentials are sent. */
export async function runQuery(structuredQuery: object): Promise<RawDoc[]> {
  const res = await fetch(`${ROOT}:runQuery?key=${KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ structuredQuery }),
  });
  if (!res.ok) throw new Error(`Firestore ${res.status}`);
  const rows = (await res.json()) as { document?: RawDoc }[];
  return rows.flatMap((r) => (r.document ? [r.document] : []));
}

/** Reads some fields of one document. Returns null if it doesn't exist. */
export async function getFields(path: string, fieldPaths: string[]): Promise<Record<string, unknown> | null> {
  const mask = fieldPaths.map((f) => `mask.fieldPaths=${encodeURIComponent(f)}`).join("&");
  const res = await fetch(`${ROOT}/${path}?${mask}&key=${KEY}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Firestore ${res.status}`);
  return decodeFields(((await res.json()) as RawDoc).fields);
}
