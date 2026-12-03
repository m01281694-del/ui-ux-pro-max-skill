/** Marque visiblement une information légale non encore fournie par le propriétaire. */
export function Todo({ children = "À compléter" }: { children?: React.ReactNode }) {
  return <span className="todo">{children}</span>;
}

export function Value({ v, todo = "À compléter" }: { v: string; todo?: string }) {
  return v ? <>{v}</> : <Todo>{todo}</Todo>;
}
