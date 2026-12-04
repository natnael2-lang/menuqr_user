import { NextResponse } from "next/server";
import { decodeFields, runQuery } from "@/lib/rest";
import type { FDish, FRestaurant } from "@/lib/types";

export const dynamic = "force-dynamic";

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : undefined);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
const fields = (...names: string[]) => ({ fields: names.map((fieldPath) => ({ fieldPath })) });

export async function GET() {
  try {
    const [restDocs, dishDocs] = await Promise.all([
      runQuery({
        from: [{ collectionId: "restaurants" }],
        where: {
          fieldFilter: { field: { fieldPath: "status" }, op: "EQUAL", value: { stringValue: "approved" } },
        },
        select: fields(
          "username", "name", "nameAm", "description", "descriptionAm",
          "location", "lat", "lng", "phone", "currency",
        ),
        limit: 2000,
      }),
      // Every dish of every restaurant. The big "image" field is left out on purpose.
      runQuery({
        from: [{ collectionId: "menu", allDescendants: true }],
        select: fields("name", "nameAm", "price", "tags", "available", "thumb"),
        limit: 20000,
      }),
    ]);

    const restaurants: FRestaurant[] = [];
    const approved = new Set<string>();
    for (const doc of restDocs) {
      const uid = doc.name.split("/").pop()!;
      const f = decodeFields(doc.fields);
      console.log(f)
      const username = str(f.username);
      const name = str(f.name);
      const location = str(f.location);
      if (!username || !name || !location) continue;
      approved.add(uid);
      restaurants.push({
        uid,
        username,
        name,
        nameAm: str(f.nameAm),
        description: str(f.description),
        descriptionAm: str(f.descriptionAm),
        location,
        lat: num(f.lat),
        lng: num(f.lng),
        phone: str(f.phone),
        currency: str(f.currency) ?? "ETB",
        dishCount: 0,
      });
    }

    const counts = new Map<string, number>();
    const dishes: FDish[] = [];
    for (const doc of dishDocs) {
      // .../restaurants/{uid}/menu/{id}
      const parts = (doc.name.split("/documents/")[1] ?? "").split("/");
      if (parts[0] !== "restaurants" || parts[2] !== "menu") continue;
      const [, uid, , id] = parts;
      if (!approved.has(uid)) continue;
      const f = decodeFields(doc.fields);
      const name = str(f.name);
      const price = num(f.price);
      if (!name || price === undefined) continue;
      counts.set(uid, (counts.get(uid) ?? 0) + 1);
      dishes.push({
        id,
        uid,
        name,
        nameAm: str(f.nameAm),
        price,
        tags: Array.isArray(f.tags) ? f.tags.filter((x): x is string => typeof x === "string") : [],
        available: f.available !== false,
        hasThumb: Boolean(str(f.thumb)),
      });
    }
    for (const r of restaurants) r.dishCount = counts.get(r.uid) ?? 0;

    return NextResponse.json(
      { restaurants: restaurants.filter((r) => r.dishCount > 0), dishes },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900" } },
    );
  } catch {
    return NextResponse.json({ error: true }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
