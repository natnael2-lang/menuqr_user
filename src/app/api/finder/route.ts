import { NextResponse } from "next/server";
import { getFinderData } from "@/lib/finder-data";

export async function GET() {
  try {
    return NextResponse.json(await getFinderData(), {
      headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900" },
    });
  } catch {
    return NextResponse.json({ error: true }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}