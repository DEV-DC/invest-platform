import { requireStaff, can } from "@/lib/auth";
import { getSettings, SETTING_DEFAULTS, type SettingKey } from "@/lib/settings";
import { resetSettings, saveSettings } from "../actions";
import { SettingsForm } from "./SettingsForm";

const TITLES: Record<SettingKey, string> = {
  brand: "Brand", theme: "Look and feel", contact: "Contact details", legal: "Registrations and legal",
  features: "Turn products on or off", trading: "Order rules", payments: "Payments",
};

export default async function SettingsPage() {
  const user = await requireStaff("settings.read");
  const s = await getSettings();
  const writable = can(user, "settings.write");
  return (
    <div className="flex flex-col gap-8 max-w-4xl">
      <div><h1 className="text-3xl font-extrabold">Settings and theme</h1><p className="text-muted">Every change here shows on the website and apps straight away.</p></div>
      {(Object.keys(SETTING_DEFAULTS) as SettingKey[]).map((g) => (
        <section key={g} id={g} className="flex flex-col gap-3">
          <div className="flex justify-between items-baseline">
            <h2 className="text-xl font-bold">{TITLES[g]}</h2>
            {writable && <form action={resetSettings.bind(null, g)}><button className="text-sm text-muted underline">Reset to defaults</button></form>}
          </div>
          {writable ? <SettingsForm group={g} values={s[g] as Record<string, unknown>} action={saveSettings.bind(null, g)} /> : <pre className="card p-4 text-sm overflow-x-auto">{JSON.stringify(s[g], null, 2)}</pre>}
        </section>
      ))}
    </div>
  );
}
