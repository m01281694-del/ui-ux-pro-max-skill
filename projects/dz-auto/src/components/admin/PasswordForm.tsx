"use client";

import { useActionState } from "react";
import { changePasswordAction, type FormState } from "@/app/admin/actions";
import { AlertIcon, Check } from "../icons";

const INITIAL: FormState = { status: "idle", message: "", attempt: 0 };

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, INITIAL);
  const e = state.status === "error" ? state.fieldErrors ?? {} : {};
  const field = (name: string, label: string, auto: string) => (
    <div className="field">
      <label className="label" htmlFor={`pw-${name}`}>
        {label}
      </label>
      <input className="input input--sm" id={`pw-${name}`} name={name} type="password" autoComplete={auto} required maxLength={256} aria-invalid={e[name] ? true : undefined} />
      {e[name] ? <p className="field-error">{e[name]}</p> : null}
    </div>
  );
  return (
    <form action={action} className="stack" style={{ "--gap": "14px", maxWidth: 420 } as React.CSSProperties}>
      {field("current", "Mot de passe actuel", "current-password")}
      {field("next", "Nouveau mot de passe", "new-password")}
      {field("confirm", "Confirmer le nouveau mot de passe", "new-password")}
      <p className="hint">12 caractères minimum, avec au moins 3 types parmi : minuscules, majuscules, chiffres, symboles.</p>
      <div aria-live="polite">
        {state.status === "success" ? (
          <div className="alert alert--success" role="status">
            <Check />
            <div>{state.message}</div>
          </div>
        ) : null}
        {state.status === "error" ? (
          <div className="alert alert--error" role="alert">
            <AlertIcon />
            <div>{state.message}</div>
          </div>
        ) : null}
      </div>
      <button type="submit" className="btn btn--primary btn--sm" disabled={pending}>
        {pending ? "Enregistrement…" : "Changer le mot de passe"}
      </button>
    </form>
  );
}
