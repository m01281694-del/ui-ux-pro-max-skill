import fs from "node:fs/promises";
import { resolveLocalPath } from "@/lib/storage";

/** Sert les photos stockées localement (hors Vercel Blob). Clés validées : aucun accès hors du dossier. */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const full = resolveLocalPath(key.join("/"));
  if (!full) return new Response("Not found", { status: 404 });
  try {
    const data = await fs.readFile(/*turbopackIgnore: true*/ full);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
