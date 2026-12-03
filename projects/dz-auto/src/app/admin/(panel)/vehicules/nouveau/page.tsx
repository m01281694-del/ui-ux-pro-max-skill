import type { Metadata } from "next";
import Link from "next/link";
import { VehicleForm } from "@/components/admin/VehicleForm";
import { getDb } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Nouveau véhicule" };

export default async function NewVehicle() {
  const settings = await getSettings(await getDb());
  return (
    <>
      <div className="admin-top">
        <div>
          <Link href="/admin/vehicules" className="link" style={{ fontSize: ".85rem" }}>
            ← Véhicules
          </Link>
          <h1 style={{ marginTop: 8 }}>Nouveau véhicule</h1>
        </div>
      </div>
      <p className="muted" style={{ marginBottom: 18 }}>
        Renseignez les informations confirmées uniquement. Les photos s&apos;ajoutent à l&apos;étape suivante, après la création.
      </p>
      <VehicleForm reservedEnabled={settings.features.reservedStatus} />
    </>
  );
}
