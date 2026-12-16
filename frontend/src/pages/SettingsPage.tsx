import React, { useState } from 'react';
import { useThemeStore } from '../store/useThemeStore';
import { 
  Settings, 
  User, 
  Moon, 
  Sun,
  Bell, 
  Globe, 
  Cpu, 
  Shield, 
  Check, 
  Save,
  Sliders
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { theme, setTheme, toggleTheme } = useThemeStore();
  const [sensitivity, setSensitivity] = useState(85);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div className="space-y-6 md:space-y-8 max-w-4xl">
      {/* Title */}
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
          <Settings className="w-5 h-5 sm:w-6 sm:h-6 text-blue-500 shrink-0" />
          <span>System Configuration & AI Model Parameters</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Manage user clearance, notification webhooks, theme preferences, and predictive neural network sensitivity thresholds.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-5 sm:space-y-6">
        {/* Profile Card */}
        <div className="glass-panel rounded-2xl p-4 sm:p-6 border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
            <User className="w-4 h-4 text-blue-500" />
            <span>Engineer Profile & Credentials</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-sans">
            <div>
              <label className="block text-slate-500 dark:text-slate-400 font-mono mb-1">Full Name</label>
              <input
                type="text"
                defaultValue="Dr. Sarah Vance"
                className="w-full p-2.5 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white font-medium focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-slate-500 dark:text-slate-400 font-mono mb-1">Role / Job Title</label>
              <input
                type="text"
                defaultValue="Chief Aerospace Systems Architect"
                className="w-full p-2.5 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white font-medium focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-slate-500 dark:text-slate-400 font-mono mb-1">Email Address</label>
              <input
                type="email"
                defaultValue="sarah.vance@aeropredict.ai"
                className="w-full p-2.5 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white font-medium focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-slate-500 dark:text-slate-400 font-mono mb-1">Security Clearance</label>
              <input
                type="text"
                disabled
                defaultValue="Level 5 — Executive Administrator"
                className="w-full p-2.5 bg-slate-200 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl text-blue-600 dark:text-blue-400 font-mono font-bold"
              />
            </div>
          </div>
        </div>

        {/* Theme Preferences Card */}
        <div className="glass-panel rounded-2xl p-4 sm:p-6 border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
            {theme === 'dark' ? <Moon className="w-4 h-4 text-blue-400 shrink-0" /> : <Sun className="w-4 h-4 text-amber-500 shrink-0" />}
            <span>Interface Theme Mode</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`p-4 rounded-xl border flex items-center space-x-3 transition-all ${
                theme === 'dark'
                  ? 'bg-slate-900 border-blue-500 ring-2 ring-blue-500/40 text-white shadow-lg'
                  : 'bg-slate-100 border-slate-300 text-slate-600 hover:text-slate-900'
              }`}
            >
              <div className="p-2.5 rounded-lg bg-slate-800 text-amber-400">
                <Moon className="w-5 h-5" />
              </div>
              <div className="text-left text-xs">
                <div className="font-bold">Dark Aerospace Mode</div>
                <div className="text-[11px] opacity-75">Boeing / NASA Mission Control Style (Default)</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`p-4 rounded-xl border flex items-center space-x-3 transition-all ${
                theme === 'light'
                  ? 'bg-white border-blue-500 ring-2 ring-blue-500/40 text-slate-900 shadow-lg'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <div className="p-2.5 rounded-lg bg-blue-50 text-blue-600">
                <Sun className="w-5 h-5" />
              </div>
              <div className="text-left text-xs">
                <div className="font-bold">Light Executive Mode</div>
                <div className="text-[11px] opacity-75">High-Contrast Commercial Fleet Daylight View</div>
              </div>
            </button>
          </div>
        </div>

        {/* AI Model & Anomaly Thresholds */}
        <div className="glass-panel rounded-2xl p-4 sm:p-6 border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
            <Cpu className="w-4 h-4 text-amber-500" />
            <span>AI Predictive Model & Anomaly Sensitivity</span>
          </h2>

          <div className="space-y-4 text-xs">
            <div>
              <div className="flex justify-between font-mono mb-1">
                <span className="text-slate-600 dark:text-slate-300">Anomaly Detection Confidence Cutoff</span>
                <span className="text-amber-500 font-bold">{sensitivity}%</span>
              </div>
              <input
                type="range"
                min="50"
                max="99"
                value={sensitivity}
                onChange={(e) => setSensitivity(Number(e.target.value))}
                className="w-full h-2 bg-slate-200 dark:bg-slate-900 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
              <span className="text-[11px] text-slate-500 mt-1 block">
                Higher sensitivity flags minor telemetry harmonic jitter earlier (increases warning count).
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-slate-500 dark:text-slate-400 font-mono mb-1">Inference Engine Model</label>
                <select className="w-full p-2.5 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white font-medium">
                  <option>AeroPredict-v4.8 Ensemble (Deep Temporal Convolution + LSTM)</option>
                  <option>AeroPredict-v3.5 Legacy Standard</option>
                  <option>Transformer Transducer Experimental Model</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-500 dark:text-slate-400 font-mono mb-1">Live Telemetry Sampling Frequency</label>
                <select className="w-full p-2.5 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white font-medium">
                  <option>Continuous High Frequency (100 Hz Streaming)</option>
                  <option>Standard Flight Sampling (10 Hz)</option>
                  <option>Batch Flight Leg Sync (Post-Landing)</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Save Button Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          {savedSuccess ? (
            <span className="text-xs text-emerald-500 font-mono font-bold flex items-center space-x-1">
              <Check className="w-4 h-4 shrink-0" />
              <span>System parameters saved successfully!</span>
            </span>
          ) : (
            <span className="text-xs text-slate-500 font-mono">
              Changes apply instantly across all active sessions.
            </span>
          )}

          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 shadow-lg transition-all"
          >
            <Save className="w-4 h-4" />
            <span>Save Settings</span>
          </button>
        </div>
      </form>
    </div>
  );
};
