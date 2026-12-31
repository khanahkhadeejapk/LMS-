"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useToast } from "@/context/ToastContext";
import {
  Settings,
  Save,
  HardDrive,
  Sparkles,
  Cloud,
  CheckCircle2,
} from "lucide-react";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<Record<string, string>>({
    site_name: "LMS Portal",
    support_email: "support@lms.edu",
    allow_registration: "false",
    max_upload_size_mb: "25",
    academic_session: "2024-2025",
    ai_default_provider: "local",
    ai_allow_user_choice: "true",
    ai_cloud_provider: "gemini",
    ai_cloud_model: "",
    ai_cloud_base_url: "",
    ai_local_base_url: "",
    ai_local_model: "",
  });
  const [cloudApiKey, setCloudApiKey] = useState("");
  const [clearCloudKey, setClearCloudKey] = useState(false);
  const [cloudKeyConfigured, setCloudKeyConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  const loadSettings = () => {
    setLoading(true);
    fetch("/api/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data.settings) {
          setCloudKeyConfigured(data.settings.ai_cloud_api_key_configured === "true");
          setSettings((prev) => ({ ...prev, ...data.settings }));
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, any> = {
        ...settings,
        ai_cloud_api_key: cloudApiKey,
        ai_cloud_api_key_clear: clearCloudKey,
      };
      delete payload.ai_cloud_api_key_configured;

      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        showToast("Platform settings saved successfully!");
        setCloudApiKey("");
        setClearCloudKey(false);
        loadSettings();
      } else {
        showToast("Failed to save settings", "error");
      }
    } catch {
      showToast("Error updating settings", "error");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-colors";

  return (
    <DashboardLayout allowedRoles={["ADMIN"]}>
      <div className="max-w-3xl space-y-6">
        <div>
          <p className="text-xs font-medium text-slate-400 mb-1">Admin portal</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-slate-950">
            Settings
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Platform identity, storage limits, and local or cloud AI provider defaults.
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          {/* AI Provider Configuration */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 space-y-5">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-semibold text-slate-950 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-slate-500" /> AI Assistant Providers
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Connect to a local Ollama runtime, a cloud LLM, or let users choose in chat.
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium shrink-0 ${
                  cloudKeyConfigured
                    ? "bg-emerald-50 border-emerald-200/70 text-emerald-700"
                    : "bg-slate-50 border-slate-200 text-slate-500"
                }`}
              >
                {cloudKeyConfigured ? (
                  <>
                    <CheckCircle2 className="w-3 h-3" /> Cloud key set
                  </>
                ) : (
                  <>
                    <Cloud className="w-3 h-3" /> Local only
                  </>
                )}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Default AI provider
                </label>
                <select
                  value={settings.ai_default_provider || "local"}
                  onChange={(e) =>
                    setSettings({ ...settings, ai_default_provider: e.target.value })
                  }
                  className={inputClass}
                >
                  <option value="local">Local LLM (Ollama)</option>
                  <option value="cloud">Cloud LLM</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  User provider toggle
                </label>
                <select
                  value={settings.ai_allow_user_choice || "true"}
                  onChange={(e) =>
                    setSettings({ ...settings, ai_allow_user_choice: e.target.value })
                  }
                  className={inputClass}
                >
                  <option value="true">Allow users to switch Local / Cloud</option>
                  <option value="false">Lock non-admins to default provider</option>
                </select>
              </div>
            </div>

            {/* Cloud LLM */}
            <div className="pt-4 border-t border-slate-100 space-y-4">
              <p className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                <Cloud className="w-3.5 h-3.5 text-slate-500" /> Cloud LLM
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Cloud provider
                  </label>
                  <select
                    value={settings.ai_cloud_provider || "gemini"}
                    onChange={(e) =>
                      setSettings({ ...settings, ai_cloud_provider: e.target.value })
                    }
                    className={inputClass}
                  >
                    <option value="gemini">Google Gemini</option>
                    <option value="openai">OpenAI-compatible (OpenAI, Groq, OpenRouter)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Cloud model{" "}
                    <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={settings.ai_cloud_model || ""}
                    onChange={(e) =>
                      setSettings({ ...settings, ai_cloud_model: e.target.value })
                    }
                    placeholder={
                      settings.ai_cloud_provider === "openai"
                        ? "gpt-4o-mini"
                        : "gemini-2.0-flash"
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              {settings.ai_cloud_provider === "openai" && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    API base URL{" "}
                    <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <input
                    type="url"
                    value={settings.ai_cloud_base_url || ""}
                    onChange={(e) =>
                      setSettings({ ...settings, ai_cloud_base_url: e.target.value })
                    }
                    placeholder="https://api.openai.com/v1"
                    className={inputClass}
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Cloud API key
                </label>
                <input
                  type="password"
                  value={cloudApiKey}
                  disabled={clearCloudKey}
                  onChange={(e) => setCloudApiKey(e.target.value)}
                  placeholder={
                    cloudKeyConfigured
                      ? "Configured — enter a new key to replace"
                      : "Paste your API key (or set GEMINI_API_KEY / OPENAI_API_KEY in .env)"
                  }
                  className={`${inputClass} disabled:opacity-50`}
                />
                {cloudKeyConfigured && (
                  <label className="mt-2 inline-flex items-center gap-2 text-xs text-slate-500 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={clearCloudKey}
                      onChange={(e) => setClearCloudKey(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    Remove saved cloud API key from database
                  </label>
                )}
              </div>
            </div>

            {/* Local Ollama Overrides */}
            <div className="pt-4 border-t border-slate-100 space-y-4">
              <p className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-slate-500" /> Local Ollama{" "}
                <span className="text-slate-400 font-normal">(overrides .env)</span>
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Ollama base URL
                  </label>
                  <input
                    type="url"
                    value={settings.ai_local_base_url || ""}
                    onChange={(e) =>
                      setSettings({ ...settings, ai_local_base_url: e.target.value })
                    }
                    placeholder="http://127.0.0.1:11434"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Local model name
                  </label>
                  <input
                    type="text"
                    value={settings.ai_local_model || ""}
                    onChange={(e) =>
                      setSettings({ ...settings, ai_local_model: e.target.value })
                    }
                    placeholder="phi4-mini:latest"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* General Branding */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 space-y-4">
            <h3 className="text-sm font-semibold text-slate-950 pb-3 border-b border-slate-100 flex items-center gap-2">
              <Settings className="w-4 h-4 text-slate-500" /> Institution Identity
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Institution / LMS Name
                </label>
                <input
                  type="text"
                  required
                  value={settings.site_name || ""}
                  onChange={(e) => setSettings({ ...settings, site_name: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Administrative Support Email
                </label>
                <input
                  type="email"
                  required
                  value={settings.support_email || ""}
                  onChange={(e) =>
                    setSettings({ ...settings, support_email: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <div className="sm:w-1/2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Active Academic Session
              </label>
              <input
                type="text"
                required
                value={settings.academic_session || ""}
                onChange={(e) =>
                  setSettings({ ...settings, academic_session: e.target.value })
                }
                className={inputClass}
              />
            </div>
          </div>

          {/* Storage & Access */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 space-y-4">
            <h3 className="text-sm font-semibold text-slate-950 pb-3 border-b border-slate-100 flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-slate-500" /> Storage & Access Policies
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Maximum Material Upload Size (MB)
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  required
                  value={settings.max_upload_size_mb || "25"}
                  onChange={(e) =>
                    setSettings({ ...settings, max_upload_size_mb: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Public Self-Registration
                </label>
                <select
                  value={settings.allow_registration || "false"}
                  onChange={(e) =>
                    setSettings({ ...settings, allow_registration: e.target.value })
                  }
                  className={inputClass}
                >
                  <option value="false">Disabled (Admin provisioned only)</option>
                  <option value="true">Enabled (Open self-registration)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving || loading}
              className="px-6 py-2.5 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-medium flex items-center gap-2 disabled:opacity-50 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? "Saving..." : "Save settings"}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
