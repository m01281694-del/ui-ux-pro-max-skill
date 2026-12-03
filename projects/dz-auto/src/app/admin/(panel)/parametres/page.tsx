import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { getDb } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Paramètres" };

export default async function SettingsPage() {
  const settings = await getSettings(await getDb());
  return (
    <>
      <div className="admin-top">
        <h1>Paramètres</h1>
      </div>
      <SettingsForm settings={settings} mailEnv={{ apiKey: Boolean(process.env.RESEND_API_KEY), from: Boolean(process.env.MAIL_FROM) }} />
    </>
  );
}
