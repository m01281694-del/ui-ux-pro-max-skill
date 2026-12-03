import { createDb, type Db } from "@/lib/db/client";

export async function memoryDb(): Promise<Db> {
  return createDb({ dataDir: "memory://", migrate: true });
}
