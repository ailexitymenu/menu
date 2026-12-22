'use client';

import { CircleCheck, CircleX, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { saveGeminiSettings, testGeminiSettings } from '@/app/admin/actions';
import { formatDate } from '@/lib/format';
import type { GeminiModelCheck, GeminiSettingsView, ModelSetting } from '@/lib/types';
import { ConfirmModal } from '../ui/modal';
import { useToast } from '../ui/toast';

const FROM = { env: "the server's .env file", default: 'the built-in default' } as const;

/** Menu-scanning AI settings. Shown only to the super admin; the actions check that again. */
export function GeminiSettings({ initial }: { initial: GeminiSettingsView }) {
  const toast = useToast();
  const [view, setView] = useState(initial);
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState(initial.model.saved ?? '');
  const [fallbackModels, setFallbackModels] = useState(initial.fallbackModels.saved ?? '');
  const [busy, setBusy] = useState<'save' | 'test' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checks, setChecks] = useState<{ results: GeminiModelCheck[]; typedKey: boolean } | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const on = view.key.hint !== null;
  const dirty =
    apiKey.trim() !== '' || model.trim() !== (view.model.saved ?? '') || fallbackModels.trim() !== (view.fallbackModels.saved ?? '');

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy('save');
    setError(null);
    const result = await saveGeminiSettings({ apiKey: apiKey.trim() || null, removeApiKey: false, model, fallbackModels });
    setBusy(null);
    if (!result.ok) return setError(result.error);
    const { view: next, changed } = result.data;
    setView(next);
    setApiKey('');
    setModel(next.model.saved ?? '');
    setFallbackModels(next.fallbackModels.saved ?? '');
    setChecks(null);
    toast(changed.length ? `Saved: ${changed.join(', ')}` : 'Nothing to change');
  };

  /** Removes only the saved key. Unsaved edits to the model fields stay in the form. */
  const removeKey = async () => {
    const result = await saveGeminiSettings({
      apiKey: null,
      removeApiKey: true,
      model: view.model.saved ?? '',
      fallbackModels: view.fallbackModels.saved ?? '',
    });
    if (!result.ok) return toast(result.error, true);
    setView(result.data.view);
    setChecks(null);
    toast('Saved key removed');
  };

  const test = async () => {
    setBusy('test');
    setError(null);
    setChecks(null);
    const typedKey = apiKey.trim() !== '';
    const result = await testGeminiSettings({ apiKey: typedKey ? apiKey.trim() : null, model, fallbackModels });
    setBusy(null);
    if (result.ok) setChecks({ results: result.data, typedKey });
    else setError(result.error);
  };

  const keyStatus = !on
    ? 'No key. Owners do not see Scan menu card until one is added.'
    : `Key ending ${view.key.hint}, ${view.key.source === 'admin' ? 'saved here' : `from ${FROM[view.key.source]}`}.`;

  return (
    <section aria-labelledby="scan-settings-title">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 id="scan-settings-title" className="title">Menu scanning</h2>
        <span className="rounded-full bg-mist px-2.5 py-1 text-xs font-semibold">Super admin only</span>
      </div>
      <div className="panel grid gap-x-12 gap-y-6 pt-5 lg:grid-cols-[1fr_2fr]">
        <div className="space-y-3 text-sm text-ink-soft">
          <p>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${on ? 'bg-ink text-white' : 'bg-accent text-ink'}`}>
              {on ? 'Scanning is on' : 'Scanning is off'}
            </span>
          </p>
          <p>
            Google Gemini reads photos of printed menus when owners use Scan menu card. Changes apply to the next scan,
            with no restart.
          </p>
          <p>Values saved here take priority over the server&apos;s .env file. Clear a field to go back to it.</p>
          {view.lastChange && (
            <p>
              Last changed {formatDate(view.lastChange.at)}
              {view.lastChange.by ? ` by ${view.lastChange.by}` : ''}.
            </p>
          )}
        </div>

        <form onSubmit={save} className="space-y-6">
          <div>
            <label htmlFor="gemini-key" className="label">API key</label>
            <p id="gemini-key-status" className="mb-2 text-sm text-ink-soft">{keyStatus}</p>
            <input
              id="gemini-key"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={on ? 'Paste a new key to replace it' : 'Paste your key'}
              autoComplete="off"
              spellCheck={false}
              maxLength={300}
              aria-describedby="gemini-key-status gemini-key-hint"
              className="field font-mono"
            />
            <p id="gemini-key-hint" className="mt-1 text-sm text-ink-soft">
              Free from{' '}
              <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" className="text-ink underline">
                Google AI Studio
              </a>
              . After saving, only its last 4 characters are shown.
            </p>
            {view.key.source === 'admin' && (
              <button
                type="button"
                className="mt-1 min-h-[2.75rem] text-sm font-semibold text-red-800 underline-offset-2 hover:underline"
                onClick={() => setConfirmRemove(true)}
              >
                Remove saved key
              </button>
            )}
          </div>

          <ModelField
            id="gemini-model"
            label="Main model"
            value={model}
            onChange={setModel}
            setting={view.model}
            hint="Reads every photo first."
          />
          <ModelField
            id="gemini-fallback"
            label="Fallback models"
            value={fallbackModels}
            onChange={setFallbackModels}
            setting={view.fallbackModels}
            hint="Tried in order when the main model is busy or out of free quota. Separate them with commas, or type none to turn this off."
          />

          {error && <p role="alert" className="alert">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn-primary" disabled={busy !== null || !dirty}>
              {busy === 'save' ? 'Saving…' : 'Save changes'}
            </button>
            <button type="button" className="btn-outline" disabled={busy !== null} onClick={test}>
              {busy === 'test' && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {busy === 'test' ? 'Testing…' : 'Test'}
            </button>
          </div>
          {busy === 'test' && <p className="text-sm text-ink-soft" aria-live="polite">Asking each model to reply. This takes up to 25 seconds.</p>}
          {checks && <TestResults {...checks} />}
        </form>
      </div>

      {confirmRemove && (
        <ConfirmModal
          title="Remove saved key?"
          body={
            view.envHasKey
              ? "Scans go back to the key in the server's .env file."
              : "There is no key in the server's .env file, so owners will no longer see Scan menu card."
          }
          action="Remove key"
          busyLabel="Removing…"
          onConfirm={removeKey}
          onClose={() => setConfirmRemove(false)}
        />
      )}
    </section>
  );
}

function ModelField(props: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  setting: ModelSetting;
  hint: string;
}) {
  const { id, label, value, onChange, setting, hint } = props;
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={setting.whenEmpty}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={300}
        aria-describedby={`${id}-hint`}
        className="field font-mono"
      />
      <p id={`${id}-hint`} className="mt-1 text-sm text-ink-soft">
        {hint} Empty uses <span className="font-mono text-ink">{setting.whenEmpty}</span> from {FROM[setting.whenEmptyFrom]}.
      </p>
    </div>
  );
}

function TestResults({ results, typedKey }: { results: GeminiModelCheck[]; typedKey: boolean }) {
  const working = results.filter((r) => r.ok).length;
  const summary =
    working === results.length
      ? 'Every model answered.'
      : working > 0
        ? 'Scans will work: at least one model answered.'
        : 'No model answered. Scans will fail until this is fixed.';
  return (
    <div aria-live="polite">
      <p className="text-sm font-semibold">
        {summary}
        {typedKey && <span className="font-normal text-ink-soft"> Tested with the key you typed, which is not saved yet.</span>}
      </p>
      <ul className="mt-2 divide-y divide-line border-t border-line">
        {results.map((r, i) => (
          <li key={r.model} className="flex gap-3 py-3 text-sm">
            {r.ok ? (
              <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-ink" aria-label="Working" />
            ) : (
              <CircleX className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-label="Failed" />
            )}
            <div className="min-w-0">
              <p>
                <span className="font-mono font-semibold">{r.model}</span>{' '}
                <span className="text-ink-soft">
                  {i === 0 ? 'main' : 'fallback'} · {(r.ms / 1000).toFixed(1)} s
                </span>
              </p>
              <p className={`break-words ${r.ok ? 'text-ink-soft' : 'text-red-800'}`}>{r.message}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
