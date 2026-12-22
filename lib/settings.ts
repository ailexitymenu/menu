import 'server-only';
import { all, run } from './db';

export type SettingKey = 'gemini_api_key' | 'gemini_model' | 'gemini_fallback_models';
export type StoredSetting = { key: SettingKey; value: string; updated_at: string; updated_by: string | null };

/** The settings saved in the admin panel. Keys that were never saved, or were cleared, are absent. */
export const readSettings = (keys: SettingKey[]) =>
  new Map(
    all<StoredSetting>(`select * from settings where key in (${keys.map((_, i) => `:k${i}`).join(', ')})`, {
      ...Object.fromEntries(keys.map((k, i) => [`k${i}`, k])),
    }).map((row) => [row.key, row]),
  );

/** Saves a value, or with null removes it so the .env value or default applies again. */
export function writeSetting(key: SettingKey, value: string | null, by: string) {
  if (value === null) {
    run('delete from settings where key = :key', { key });
    return;
  }
  run(
    `insert into settings (key, value, updated_at, updated_by) values (:key, :value, :now, :by)
     on conflict (key) do update set value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
    { key, value, now: new Date().toISOString(), by },
  );
}
