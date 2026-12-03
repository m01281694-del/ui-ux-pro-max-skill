"use client";

import { useRef } from "react";
import { Trash } from "../icons";

/** Suppression avec boîte de confirmation accessible (dialog natif). */
export function ConfirmDelete({
  action,
  fields,
  label = "Supprimer",
  title,
  body,
  small = false,
}: {
  action: (fd: FormData) => Promise<void>;
  fields: Record<string, string>;
  label?: string;
  title: string;
  body: string;
  small?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={`btn btn--danger ${small ? "btn--xs" : "btn--sm"}`} onClick={() => ref.current?.showModal()}>
        <Trash width={14} height={14} /> {label}
      </button>
      <dialog ref={ref} className="dialog" aria-labelledby="dlg-title">
        <form action={action} className="stack" style={{ "--gap": "16px" } as React.CSSProperties}>
          {Object.entries(fields).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          <h2 id="dlg-title" className="title-md" style={{ fontSize: "1.3rem" }}>
            {title}
          </h2>
          <p className="muted">{body}</p>
          <div className="row">
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => ref.current?.close()} autoFocus>
              Annuler
            </button>
            <button type="submit" className="btn btn--danger btn--sm">
              <Trash width={14} height={14} /> Supprimer définitivement
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
