"use client";

import { useActionState } from "react";
import { loginAction, type FormState } from "@/app/admin/actions";
import { AlertIcon } from "../icons";

const INITIAL: FormState = { status: "idle", message: "", attempt: 0 };

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, INITIAL);
  return (
    <form action={action} className="stack" style={{ "--gap": "16px" } as React.CSSProperties}>
      <div className="field">
        <label className="label" htmlFor="email">
          E-mail
        </label>
        <input className="input" id="email" name="email" type="email" autoComplete="username" required maxLength={200} autoFocus />
      </div>
      <div className="field">
        <label className="label" htmlFor="password">
          Mot de passe
        </label>
        <input className="input" id="password" name="password" type="password" autoComplete="current-password" required maxLength={256} />
      </div>
      <div aria-live="polite">
        {state.status === "error" ? (
          <div className="alert alert--error" role="alert">
            <AlertIcon />
            <div>{state.message}</div>
          </div>
        ) : null}
      </div>
      <button className="btn btn--primary" type="submit" disabled={pending}>
        {pending ? (
          <>
            <span className="spinner" aria-hidden="true" /> Connexion…
          </>
        ) : (
          "Se connecter"
        )}
      </button>
    </form>
  );
}
