"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Upload } from "../icons";

const ACCEPT = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_SOURCE = 25 * 1024 * 1024;
const SEND_LIMIT = 3.8 * 1024 * 1024; // sous la limite de requête des hébergeurs (≈ 4,5 Mo sur Vercel)
const MAX_EDGE = 2600;

type Row = { name: string; state: "waiting" | "sending" | "done" | "error"; message?: string };

/** Réduit l'image dans le navigateur si elle est trop lourde : l'envoi reste rapide et sous les limites. */
async function prepare(file: File): Promise<Blob> {
  if (file.size <= SEND_LIMIT) return file;
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const q of [0.9, 0.82, 0.72]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", q));
    if (blob && blob.size <= SEND_LIMIT) return blob;
  }
  throw new Error("Image trop lourde même après réduction.");
}

export function PhotoUploader({ vehicleId, remaining, kind = "photo" }: { vehicleId: string; remaining: number; kind?: "photo" | "spin" }) {
  const isSpin = kind === "spin";
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);

  const upload = async (files: File[]) => {
    if (!files.length || busy) return;
    // Séquence 360° : l'ordre de rotation suit l'ordre alphabétique des fichiers (IMG_001, IMG_002…).
    const ordered = isSpin ? [...files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })) : files;
    const list = ordered.slice(0, Math.max(0, remaining));
    const skipped = files.length - list.length;
    const initial: Row[] = list.map((f) => ({ name: f.name, state: "waiting" }));
    if (skipped > 0) initial.push({ name: `${skipped} fichier(s)`, state: "error", message: isSpin ? "Limite d'images 360° atteinte" : "Limite de photos atteinte" });
    setRows(initial);
    setBusy(true);
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      const set = (patch: Partial<Row>) => setRows((r) => r.map((row, j) => (j === i ? { ...row, ...patch } : row)));
      if (!ACCEPT.includes(f.type)) {
        set({ state: "error", message: "Format non accepté (JPEG, PNG, WebP, AVIF)" });
        continue;
      }
      if (f.size > MAX_SOURCE) {
        set({ state: "error", message: "Fichier trop lourd (25 Mo maximum)" });
        continue;
      }
      set({ state: "sending" });
      try {
        const body = new FormData();
        body.append("file", await prepare(f), f.name);
        const res = await fetch(`/api/admin/upload?vehicle=${encodeURIComponent(vehicleId)}${isSpin ? "&kind=spin" : ""}`, {
          method: "POST",
          body,
          headers: { "x-dz-upload": "1" },
          credentials: "same-origin",
        });
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        if (!res.ok) set({ state: "error", message: json.error ?? `Erreur ${res.status}` });
        else set({ state: "done", message: "Enregistrée" });
      } catch (e) {
        set({ state: "error", message: e instanceof Error ? e.message : "Envoi impossible" });
      }
    }
    setBusy(false);
    if (input.current) input.current.value = "";
    router.refresh();
  };

  return (
    <div>
      <div
        className="dropzone"
        data-over={over}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          upload([...e.dataTransfer.files]);
        }}
      >
        <Upload />
        <p>{isSpin ? "Glissez la séquence 360° ici ou" : "Glissez vos photos ici ou"}</p>
        <label className="btn btn--ghost btn--sm" style={{ cursor: "pointer" }}>
          Choisir des fichiers
          <input ref={input} type="file" accept={ACCEPT.join(",")} multiple className="sr-only" disabled={busy || remaining <= 0} onChange={(e) => upload([...(e.target.files ?? [])])} />
        </label>
        {isSpin ? (
          <p className="hint">
            Photos réelles prises en tournant autour du véhicule, même hauteur et même cadrage, de 12 à 72 images. Elles sont classées
            par nom de fichier (IMG_001, IMG_002…). {remaining} image(s) restante(s).
          </p>
        ) : (
        <p className="hint">
          JPEG, PNG, WebP ou AVIF · 320 px minimum · {remaining} photo(s) restante(s). Les photos sont recadrées automatiquement en
          plusieurs tailles et leurs métadonnées (GPS, appareil) supprimées.
        </p>
        )}
      </div>
      {rows.length ? (
        <ul className="uploads" aria-live="polite" style={{ listStyle: "none", padding: 0 }}>
          {rows.map((r, i) => (
            <li key={i} className="upload-row" data-state={r.state}>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name}</span>
              <span>{r.state === "sending" ? "Envoi…" : r.state === "waiting" ? "En attente" : r.message}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
