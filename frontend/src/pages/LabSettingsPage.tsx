import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ResearchMode, UserPreferences } from '../types';

export const LabSettingsPage: React.FC = () => {
  const { user, updatePreferences } = useAuth();

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [affiliation, setAffiliation] = useState(user?.affiliation || '');
  const [prefs, setPrefs] = useState<UserPreferences>(
    user?.preferences || {
      theme: 'science-kingdom',
      animationsEnabled: true,
      reducedMotion: false,
      notificationsEnabled: true,
      defaultResearchMode: 'QUICK_DISCOVERY',
    }
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    setError(null);
    try {
      await updatePreferences(prefs, {
        displayName: displayName.trim(),
        affiliation: affiliation.trim(),
      });
      setSavedMsg('Laboratory preferences updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save preferences.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <p className="font-mono text-xs uppercase tracking-widest text-[#53D4DE]">
          WORKSPACE CONFIGURATION
        </p>
        <h1 className="heading-condensed text-3xl font-extrabold uppercase text-[#EAE6D3]">
          Lab Settings
        </h1>
      </div>

      {savedMsg && (
        <div className="rounded-lg border border-[#A8D96C]/50 bg-[#A8D96C]/15 p-3 text-xs text-[#BCE884]">
          {savedMsg}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-400/50 bg-red-500/10 p-3 text-xs text-red-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSave} className="lab-panel p-6 space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#D8D2B5] mb-1.5" htmlFor="set-name">
              Display Name
            </label>
            <input
              id="set-name"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="lab-input"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#D8D2B5] mb-1.5" htmlFor="set-aff">
              Research Affiliation
            </label>
            <input
              id="set-aff"
              type="text"
              value={affiliation}
              onChange={(e) => setAffiliation(e.target.value)}
              className="lab-input"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#D8D2B5] mb-1.5" htmlFor="set-theme">
              Theme Variant
            </label>
            <select
              id="set-theme"
              value={prefs.theme}
              onChange={(e) =>
                setPrefs({ ...prefs, theme: e.target.value as UserPreferences['theme'] })
              }
              className="lab-input"
            >
              <option value="science-kingdom">Science Kingdom (Forest & Parchment)</option>
              <option value="obsidian-high-contrast">Obsidian High Contrast</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#D8D2B5] mb-1.5" htmlFor="set-mode">
              Default Research Mode
            </label>
            <select
              id="set-mode"
              value={prefs.defaultResearchMode}
              onChange={(e) =>
                setPrefs({ ...prefs, defaultResearchMode: e.target.value as ResearchMode })
              }
              className="lab-input"
            >
              <option value="QUICK_DISCOVERY">Quick Discovery</option>
              <option value="DEEP_INVESTIGATION">Deep Investigation</option>
              <option value="COMPARATIVE_EXPERIMENT">Comparative Experiment</option>
            </select>
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-[#53D4DE]/15">
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-[#EAE6D3]">Reduced Motion Accessibility</p>
              <p className="text-xs text-[#D8D2B5]/70">Disables reactor rotation and ambient transitions.</p>
            </div>
            <input
              type="checkbox"
              checked={prefs.reducedMotion}
              onChange={(e) => setPrefs({ ...prefs, reducedMotion: e.target.checked })}
              className="h-4 w-4 accent-[#A8D96C]"
            />
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-[#EAE6D3]">Laboratory Animations</p>
              <p className="text-xs text-[#D8D2B5]/70">Enable smooth reactor rings and status pulses.</p>
            </div>
            <input
              type="checkbox"
              checked={prefs.animationsEnabled}
              onChange={(e) => setPrefs({ ...prefs, animationsEnabled: e.target.checked })}
              className="h-4 w-4 accent-[#A8D96C]"
            />
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-[#EAE6D3]">Completion Notifications</p>
              <p className="text-xs text-[#D8D2B5]/70">Show live toast updates when reports finalize.</p>
            </div>
            <input
              type="checkbox"
              checked={prefs.notificationsEnabled}
              onChange={(e) => setPrefs({ ...prefs, notificationsEnabled: e.target.checked })}
              className="h-4 w-4 accent-[#A8D96C]"
            />
          </label>
        </div>

        <button type="submit" disabled={saving} className="btn-science">
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Lab Configuration'}
        </button>
      </form>
    </div>
  );
};
