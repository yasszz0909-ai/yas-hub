"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { HiyoriMood } from "./HiyoriDialogs";

export interface HiyoriSettings {
  // Visibility & Position
  enabled: boolean;
  position: "bottom-left" | "bottom-right" | "top-left" | "top-right";
  customPosition: { x: number; y: number };
  size: "small" | "medium" | "large" | "xlarge";
  opacity: number; // 0-100
  
  // Voice
  voiceEnabled: boolean;
  voiceVolume: number; // 0-100
  voiceSpeed: number; // 0.5-1.5
  voicePitch: number; // -0.2 to 0.2
  autoSpeak: boolean;
  quietHours: { enabled: boolean; start: string; end: string }; // HH:MM format
  
  // Behavior
  activityLevel: "low" | "medium" | "high";
  idleChatterFrequency: number; // 0-100
  physicsEnabled: boolean;
  autoLookAtCursor: boolean;
  clickThroughWhenDisabled: boolean;
  
  // Appearance
  outfit: string;
  accessories: string[];
  colorTint: { hair: string; eyes: string; clothes: string };
  showNameTag: boolean;
  customName: string;
  
  // Accessibility
  reducedMotion: boolean;
  highContrast: boolean;
  showSubtitles: boolean;
  speechBubbleSize: "small" | "medium" | "large";
  
  // Advanced
  debugMode: boolean;
  logLevel: "error" | "warn" | "info" | "debug";
}

const DEFAULT_SETTINGS: HiyoriSettings = {
  enabled: true,
  position: "bottom-left",
  customPosition: { x: 20, y: 20 },
  size: "medium",
  opacity: 100,
  voiceEnabled: true,
  voiceVolume: 80,
  voiceSpeed: 1.0,
  voicePitch: 0,
  autoSpeak: true,
  quietHours: { enabled: true, start: "23:00", end: "07:00" },
  activityLevel: "medium",
  idleChatterFrequency: 50,
  physicsEnabled: true,
  autoLookAtCursor: true,
  clickThroughWhenDisabled: false,
  outfit: "default",
  accessories: [],
  colorTint: { hair: "#ff6b9d", eyes: "#4ecdc4", clothes: "#ffd93d" },
  showNameTag: true,
  customName: "Hiyori",
  reducedMotion: false,
  highContrast: false,
  showSubtitles: true,
  speechBubbleSize: "medium",
  debugMode: false,
  logLevel: "info",
};

const STORAGE_KEY = "yas-hub:hiyori:v1";

const OUTFITS = [
  { id: "default", name: "Default", preview: "👗" },
  { id: "casual", name: "Casual", preview: "👕" },
  { id: "maid", name: "Maid", preview: "🎀" },
  { id: "school", name: "School Uniform", preview: "🏫" },
  { id: "winter", name: "Winter", preview: "🧥" },
  { id: "summer", name: "Summer", preview: "👙" },
];

const ACCESSORIES = [
  { id: "none", name: "None", preview: "" },
  { id: "headphones", name: "Headphones", preview: "🎧" },
  { id: "hairclip", name: "Hair Clip", preview: "📎" },
  { id: "ribbon", name: "Ribbon", preview: "🎀" },
  { id: "glasses", name: "Glasses", preview: "👓" },
  { id: "cat_ears", name: "Cat Ears", preview: "🐱" },
  { id: "wings", name: "Wings", preview: "👼" },
];

const SIZE_MAP = {
  small: { width: 150, height: 180, label: "Small (150px)" },
  medium: { width: 200, height: 250, label: "Medium (200px)" },
  large: { width: 250, height: 310, label: "Large (250px)" },
  xlarge: { width: 300, height: 380, label: "X-Large (300px)" },
};

function HiyoriSettingsPanel({
  isOpen,
  onClose,
  onSettingsChange,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSettingsChange: (settings: Partial<HiyoriSettings>) => void;
}) {
  const [settings, setSettings] = useState<HiyoriSettings>(DEFAULT_SETTINGS);
  const [activeTab, setActiveTab] = useState<keyof typeof TABS>("general");
  const [isDirty, setIsDirty] = useState(false);
  const importFileRef = useRef<HTMLInputElement>(null);

  const TABS = {
    general: "⚙️ General",
    voice: "🔊 Voice",
    behavior: "🎭 Behavior",
    appearance: "🎨 Appearance",
    accessibility: "♿ Accessibility",
    advanced: "🔧 Advanced",
  };

  // Load settings from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setSettings({ ...DEFAULT_SETTINGS, ...parsed });
      }
    } catch (e) {
      console.warn("Failed to load Hiyori settings:", e);
    }
  }, []);

  // Save settings to localStorage
  const saveSettings = useCallback((newSettings: HiyoriSettings) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newSettings));
      setIsDirty(false);
      onSettingsChange(newSettings);
    } catch (e) {
      console.error("Failed to save Hiyori settings:", e);
    }
  }, [onSettingsChange]);

  const updateSetting = useCallback(<K extends keyof HiyoriSettings>(
    key: K,
    value: HiyoriSettings[K]
  ) => {
    setSettings(prev => {
      const updated = { ...prev, [key]: value };
      setIsDirty(true);
      return updated;
    });
  }, []);

  const updateNestedSetting = useCallback(<K extends keyof HiyoriSettings>(
    key: K,
    nestedKey: string,
    value: any
  ) => {
    setSettings(prev => {
      const currentValue = prev[key];
      const updated = { 
        ...prev, 
        [key]: { ...(currentValue as object), [nestedKey]: value } 
      };
      setIsDirty(true);
      return updated;
    });
  }, []);

  const resetToDefaults = () => {
    if (confirm("Reset all settings to defaults?")) {
      saveSettings(DEFAULT_SETTINGS);
    }
  };

  const exportSettings = () => {
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hiyori-settings.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const importSettings = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const imported = JSON.parse(e.target?.result as string);
        const validated = { ...DEFAULT_SETTINGS, ...imported };
        setSettings(validated);
        saveSettings(validated);
      } catch (err) {
        alert("Invalid settings file");
      }
    };
    reader.readAsText(file);
  };

  const triggerImport = useCallback(() => {
    importFileRef.current?.click();
  }, []);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Panel */}
      <div
        className="relative w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-pink-50 to-orange-50">
          <h2 id="settings-title" className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <span className="text-2xl">🌸</span>
            Hiyori Settings
          </h2>
          <div className="flex items-center gap-2">
            {isDirty && (
              <span className="text-xs text-orange-600 bg-orange-50 px-2 py-1 rounded">Unsaved</span>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-gray-200 transition-colors"
              aria-label="Close settings"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 overflow-x-auto p-2 bg-gray-50">
          {Object.entries(TABS).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setActiveTab(key as keyof typeof TABS)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                activeTab === key
                  ? "bg-white text-pink-600 shadow-sm"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {activeTab === "general" && <GeneralTab settings={settings} onChange={updateSetting} />}
          {activeTab === "voice" && <VoiceTab settings={settings} onChange={updateSetting} onNestedChange={updateNestedSetting} />}
          {activeTab === "behavior" && <BehaviorTab settings={settings} onChange={updateSetting} onNestedChange={updateNestedSetting} />}
          {activeTab === "appearance" && <AppearanceTab settings={settings} onChange={updateSetting} onNestedChange={updateNestedSetting} />}
          {activeTab === "accessibility" && <AccessibilityTab settings={settings} onChange={updateSetting} />}
          {activeTab === "advanced" && <AdvancedTab settings={settings} onChange={updateSetting} onSave={saveSettings} onReset={resetToDefaults} onExport={exportSettings} onImport={triggerImport} />}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center gap-2">
            <button
              onClick={exportSettings}
              className="text-sm text-gray-600 hover:text-gray-900"
            >
              📤 Export
            </button>
            <input
              type="file"
              accept=".json"
              onChange={e => e.target.files?.[0] && importSettings(e.target.files[0])}
              className="hidden"
              id="import-file"
              ref={importFileRef}
            />
            <button
              onClick={() => importFileRef.current?.click()}
              className="text-sm text-gray-600 hover:text-gray-900"
            >
              📥 Import
            </button>
            <button
              onClick={resetToDefaults}
              className="text-sm text-red-600 hover:text-red-900"
            >
              ↩️ Reset
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-900 font-medium"
            >
              Cancel
            </button>
            <button
              onClick={() => { saveSettings(settings); onClose(); }}
              className="px-4 py-2 bg-pink-600 text-white rounded-lg font-medium hover:bg-pink-700 transition-colors"
              disabled={!isDirty}
            >
              Save & Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ===== TAB COMPONENTS =====

function GeneralTab({ settings, onChange }: { settings: HiyoriSettings; onChange: (k: keyof HiyoriSettings, v: any) => void }) {
  return (
    <div className="space-y-6">
      <section>
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">👁️ Visibility & Position</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={settings.enabled}
              onChange={e => onChange("enabled", e.target.checked)}
              className="w-5 h-5 text-pink-600 rounded focus:ring-2 focus:ring-pink-500"
            />
            <span className="font-medium">Enable Hiyori</span>
          </label>
          <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showNameTag}
              onChange={e => onChange("showNameTag", e.target.checked)}
              className="w-5 h-5 text-pink-600 rounded focus:ring-2 focus:ring-pink-500"
            />
            <span className="font-medium">Show Name Tag</span>
          </label>
        </div>

        <div className="space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-gray-700 mb-1 block">Position</span>
            <div className="grid grid-cols-4 gap-2">
              {["bottom-left", "bottom-right", "top-left", "top-right"].map(pos => (
                <button
                  key={pos}
                  onClick={() => onChange("position", pos as any)}
                  className={`p-3 rounded-lg border-2 text-sm transition-all ${
                    settings.position === pos
                      ? "border-pink-500 bg-pink-50 text-pink-700"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  {pos.replace("-", " ").replace(/\b\w/g, c => c.toUpperCase())}
                </button>
              ))}
            </div>
          </label>

          <label className="block">
            <span className="text-sm font-medium text-gray-700 mb-1 block">Size: {SIZE_MAP[settings.size].label}</span>
            <select
              value={settings.size}
              onChange={e => onChange("size", e.target.value as any)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500"
            >
              {Object.entries(SIZE_MAP).map(([key, val]) => (
                <option key={key} value={key}>{val.label}</option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-sm font-medium text-gray-700 mb-1 block">Opacity: {settings.opacity}%</span>
            <input
              type="range"
              min="0"
              max="100"
              value={settings.opacity}
              onChange={e => onChange("opacity", Number(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-pink-500"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-gray-700 mb-1 block">Custom Name</span>
            <input
              type="text"
              value={settings.customName}
              onChange={e => onChange("customName", e.target.value)}
              placeholder="Hiyori"
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500"
              maxLength={20}
            />
          </label>
        </div>
      </section>
    </div>
  );
}

function VoiceTab({ settings, onChange, onNestedChange }: { settings: HiyoriSettings; onChange: (k: keyof HiyoriSettings, v: any) => void; onNestedChange: (k: keyof HiyoriSettings, nk: string, v: any) => void }) {
  const isQuietHours = () => {
    if (!settings.quietHours.enabled) return false;
    const now = new Date();
    const current = now.getHours() * 60 + now.getMinutes();
    const [startH, startM] = settings.quietHours.start.split(":").map(Number);
    const [endH, endM] = settings.quietHours.end.split(":").map(Number);
    const start = startH * 60 + startM;
    const end = endH * 60 + endM;
    if (start <= end) return current >= start && current <= end;
    return current >= start || current <= end;
  };

  return (
    <div className="space-y-6">
      <section>
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">🔊 Voice Settings</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={settings.voiceEnabled}
              onChange={e => onChange("voiceEnabled", e.target.checked)}
              className="w-5 h-5 text-pink-600 rounded focus:ring-2 focus:ring-pink-500"
            />
            <span className="font-medium">Enable Voice (VOICEVOX)</span>
          </label>
          <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={settings.autoSpeak}
              onChange={e => onChange("autoSpeak", e.target.checked)}
              className="w-5 h-5 text-pink-600 rounded focus:ring-2 focus:ring-pink-500"
            />
            <span className="font-medium">Auto Speak Dialogs</span>
          </label>
        </div>

        <div className="space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-gray-700 mb-1 block">Volume: {settings.voiceVolume}%</span>
            <input
              type="range"
              min="0"
              max="100"
              value={settings.voiceVolume}
              onChange={e => onChange("voiceVolume", Number(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-pink-500"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-gray-700 mb-1 block">Speed: {settings.voiceSpeed.toFixed(1)}x</span>
            <input
              type="range"
              min="0.5"
              max="1.5"
              step="0.1"
              value={settings.voiceSpeed}
              onChange={e => onChange("voiceSpeed", Number(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-pink-500"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-gray-700 mb-1 block">Pitch: {settings.voicePitch >= 0 ? "+" : ""}{settings.voicePitch.toFixed(2)}</span>
            <input
              type="range"
              min="-0.2"
              max="0.2"
              step="0.01"
              value={settings.voicePitch}
              onChange={e => onChange("voicePitch", Number(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-pink-500"
            />
          </label>
        </div>

        <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex items-center gap-2 mb-2">
            <input
              type="checkbox"
              id="quiet-hours"
              checked={settings.quietHours.enabled}
              onChange={e => onNestedChange("quietHours", "enabled", e.target.checked)}
              className="w-5 h-5 text-pink-600 rounded focus:ring-2 focus:ring-pink-500"
            />
            <label htmlFor="quiet-hours" className="font-medium text-gray-800">Quiet Hours</label>
            {isQuietHours() && <span className="ml-2 text-xs text-blue-700 bg-blue-100 px-2 py-1 rounded">Active Now 🌙</span>}
          </div>
          <div className="grid grid-cols-2 gap-4" style={{ opacity: settings.quietHours.enabled ? 1 : 0.5, pointerEvents: settings.quietHours.enabled ? "auto" : "none" }}>
            <label className="block">
              <span className="text-sm text-gray-600">Start</span>
              <input
                type="time"
                value={settings.quietHours.start}
                onChange={e => onNestedChange("quietHours", "start", e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500"
              />
            </label>
            <label className="block">
              <span className="text-sm text-gray-600">End</span>
              <input
                type="time"
                value={settings.quietHours.end}
                onChange={e => onNestedChange("quietHours", "end", e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500"
              />
            </label>
          </div>
        </div>
      </section>
    </div>
  );
}

function BehaviorTab({ settings, onChange, onNestedChange }: { settings: HiyoriSettings; onChange: (k: keyof HiyoriSettings, v: any) => void; onNestedChange: (k: keyof HiyoriSettings, nk: string, v: any) => void }) {
  return (
    <div className="space-y-6">
      <section>
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">🎭 Behavior Settings</h3>
        
        <div className="space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-gray-700 mb-1 block">Activity Level</span>
            <div className="grid grid-cols-3 gap-2">
              {["low", "medium", "high"].map(level => (
                <button
                  key={level}
                  onClick={() => onChange("activityLevel", level as any)}
                  className={`p-3 rounded-lg border-2 text-sm transition-all capitalize ${
                    settings.activityLevel === level
                      ? "border-pink-500 bg-pink-50 text-pink-700"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </label>

          <label className="block">
            <span className="text-sm font-medium text-gray-700 mb-1 block">Idle Chatter Frequency: {settings.idleChatterFrequency}%</span>
            <input
              type="range"
              min="0"
              max="100"
              value={settings.idleChatterFrequency}
              onChange={e => onChange("idleChatterFrequency", Number(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-pink-500"
            />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={settings.physicsEnabled}
                onChange={e => onChange("physicsEnabled", e.target.checked)}
                className="w-5 h-5 text-pink-600 rounded focus:ring-2 focus:ring-pink-500"
              />
              <span className="font-medium">Physics (Hair/Clothes)</span>
            </label>
            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={settings.autoLookAtCursor}
                onChange={e => onChange("autoLookAtCursor", e.target.checked)}
                className="w-5 h-5 text-pink-600 rounded focus:ring-2 focus:ring-pink-500"
              />
              <span className="font-medium">Look at Cursor</span>
            </label>
            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={settings.clickThroughWhenDisabled}
                onChange={e => onChange("clickThroughWhenDisabled", e.target.checked)}
                className="w-5 h-5 text-pink-600 rounded focus:ring-2 focus:ring-pink-500"
              />
              <span className="font-medium">Click Through When Disabled</span>
            </label>
          </div>
        </div>
      </section>
    </div>
  );
}

function AppearanceTab({ settings, onChange, onNestedChange }: { settings: HiyoriSettings; onChange: (k: keyof HiyoriSettings, v: any) => void; onNestedChange: (k: keyof HiyoriSettings, nk: string, v: any) => void }) {
  return (
    <div className="space-y-6">
      <section>
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">🎨 Appearance</h3>
        
        <div className="space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-gray-700 mb-2 block">Outfit</span>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
              {OUTFITS.map(outfit => (
                <button
                  key={outfit.id}
                  onClick={() => onChange("outfit", outfit.id)}
                  className={`p-4 rounded-lg border-2 text-center transition-all ${
                    settings.outfit === outfit.id
                      ? "border-pink-500 bg-pink-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <span className="text-2xl block mb-1">{outfit.preview}</span>
                  <span className="text-sm font-medium capitalize">{outfit.name}</span>
                </button>
              ))}
            </div>
          </label>

          <label className="block">
            <span className="text-sm font-medium text-gray-700 mb-2 block">Accessories</span>
            <div className="flex flex-wrap gap-2">
              {ACCESSORIES.map(acc => (
                <button
                  key={acc.id}
                  onClick={() => {
                    const current = settings.accessories.includes(acc.id)
                      ? settings.accessories.filter(a => a !== acc.id)
                      : [...settings.accessories, acc.id];
                    onChange("accessories", current);
                  }}
                  className={`px-4 py-2 rounded-full text-sm transition-all flex items-center gap-1 ${
                    settings.accessories.includes(acc.id)
                      ? "bg-pink-100 text-pink-700 border-pink-300"
                      : "bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200"
                  } border`}
                >
                  {acc.preview} {acc.name}
                </button>
              ))}
            </div>
          </label>

          <label className="block">
            <span className="text-sm font-medium text-gray-700 mb-2 block">Color Tints</span>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <span className="text-sm text-gray-600 block mb-1">Hair</span>
                <input
                  type="color"
                  value={settings.colorTint.hair}
                  onChange={e => onNestedChange("colorTint", "hair", e.target.value)}
                  className="w-full h-10 rounded-lg border border-gray-300 cursor-pointer"
                />
              </div>
              <div>
                <span className="text-sm text-gray-600 block mb-1">Eyes</span>
                <input
                  type="color"
                  value={settings.colorTint.eyes}
                  onChange={e => onNestedChange("colorTint", "eyes", e.target.value)}
                  className="w-full h-10 rounded-lg border border-gray-300 cursor-pointer"
                />
              </div>
              <div>
                <span className="text-sm text-gray-600 block mb-1">Clothes</span>
                <input
                  type="color"
                  value={settings.colorTint.clothes}
                  onChange={e => onNestedChange("colorTint", "clothes", e.target.value)}
                  className="w-full h-10 rounded-lg border border-gray-300 cursor-pointer"
                />
              </div>
            </div>
          </label>
        </div>
      </section>
    </div>
  );
}

function AccessibilityTab({ settings, onChange }: { settings: HiyoriSettings; onChange: (k: keyof HiyoriSettings, v: any) => void }) {
  return (
    <div className="space-y-6">
      <section>
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">♿ Accessibility</h3>
        
        <div className="space-y-4">
          <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={e => onChange("reducedMotion", e.target.checked)}
              className="w-5 h-5 text-pink-600 rounded focus:ring-2 focus:ring-pink-500"
            />
            <div>
              <span className="font-medium block">Reduced Motion</span>
              <span className="text-sm text-gray-500">Disable animations and physics</span>
            </div>
          </label>

          <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={settings.highContrast}
              onChange={e => onChange("highContrast", e.target.checked)}
              className="w-5 h-5 text-pink-600 rounded focus:ring-2 focus:ring-pink-500"
            />
            <div>
              <span className="font-medium block">High Contrast</span>
              <span className="text-sm text-gray-500">Increase contrast for better visibility</span>
            </div>
          </label>

          <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showSubtitles}
              onChange={e => onChange("showSubtitles", e.target.checked)}
              className="w-5 h-5 text-pink-600 rounded focus:ring-2 focus:ring-pink-500"
            />
            <div>
              <span className="font-medium block">Show Subtitles</span>
              <span className="text-sm text-gray-500">Display text for voice dialogs</span>
            </div>
          </label>

          <label className="block">
            <span className="text-sm font-medium text-gray-700 mb-1 block">Speech Bubble Size</span>
            <div className="grid grid-cols-3 gap-2">
              {["small", "medium", "large"].map(size => (
                <button
                  key={size}
                  onClick={() => onChange("speechBubbleSize", size as any)}
                  className={`p-3 rounded-lg border-2 text-sm transition-all capitalize ${
                    settings.speechBubbleSize === size
                      ? "border-pink-500 bg-pink-50 text-pink-700"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </label>
        </div>
      </section>
    </div>
  );
}

function AdvancedTab({ settings, onChange, onSave, onReset, onExport, onImport }: { 
  settings: HiyoriSettings; 
  onChange: (k: keyof HiyoriSettings, v: any) => void;
  onSave: (s: HiyoriSettings) => void;
  onReset: () => void;
  onExport: () => void;
  onImport: () => void;
}) {
  return (
    <div className="space-y-6">
      <section>
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">🔧 Advanced</h3>
        
        <div className="space-y-4">
          <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={settings.debugMode}
              onChange={e => onChange("debugMode", e.target.checked)}
              className="w-5 h-5 text-pink-600 rounded focus:ring-2 focus:ring-pink-500"
            />
            <div>
              <span className="font-medium block">Debug Mode</span>
              <span className="text-sm text-gray-500">Show debug info in console</span>
            </div>
          </label>

          <label className="block">
            <span className="text-sm font-medium text-gray-700 mb-1 block">Log Level</span>
            <select
              value={settings.logLevel}
              onChange={e => onChange("logLevel", e.target.value as any)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500"
            >
              <option value="error">Error Only</option>
              <option value="warn">Warning + Error</option>
              <option value="info">Info + Warning + Error</option>
              <option value="debug">Debug (Verbose)</option>
            </select>
          </label>

          <div className="pt-4 border-t border-gray-200">
            <h4 className="font-medium text-gray-700 mb-3">Data Management</h4>
            <div className="flex flex-wrap gap-2">
              <button onClick={onExport} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm">
                📤 Export Settings
              </button>
              <button onClick={onImport} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm">
                📥 Import Settings
              </button>
              <button onClick={onReset} className="px-4 py-2 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition-colors text-sm">
                ↩️ Reset to Defaults
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-200">
            <h4 className="font-medium text-gray-700 mb-3">Storage Info</h4>
            <div className="text-sm text-gray-600 space-y-1 font-mono">
              <div>Key: <code>yas-hub:hiyori:v1</code></div>
              <div>Size: ~{JSON.stringify(settings).length} bytes</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export { HiyoriSettingsPanel, type HiyoriSettings as HiyoriSettingsType, DEFAULT_SETTINGS, STORAGE_KEY };