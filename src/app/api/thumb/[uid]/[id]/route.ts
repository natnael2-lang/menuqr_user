import { getFields } from "@/lib/rest";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ uid: string; id: string }> }) {
  const { uid, id } = await params;
  const safe = /^[\w-]{1,64}$/;
  if (!safe.test(uid) || !safe.test(id)) return new Response(null, { status: 400 });

  try {
    const f = await getFields(`restaurants/${uid}/menu/${id}`, ["thumb"]);
    const thumb = typeof f?.thumb === "string" ? f.thumb : "";
    const m = /^data:(image\/[a-z+.-]+);base64,(.+)$/i.exec(thumb);
    if (!m) return new Response(null, { status: 404, headers: { "Cache-Control": "public, s-maxage=300" } });
    return new Response(new Uint8Array(Buffer.from(m[2], "base64")), {
      headers: {
        "Content-Type": m[1],
        "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
      },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
