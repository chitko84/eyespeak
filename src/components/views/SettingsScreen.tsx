import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { PrivacyManager, PrivacyStats } from "@/services/privacyManager";
import { CaregiverService } from "@/services/caregiverService";
import { 
  Settings as SettingsIcon, 
  Volume2, 
  Moon, 
  Eye, 
  User, 
  Trash2, 
  Accessibility,
  Download,
  Upload,
  MessageSquare,
  ShieldAlert,
  Palette,
  LayoutGrid,
  ChevronRight,
  Globe,
  Zap,
  Activity,
  HelpCircle,
  Cpu,
  Clock,
  LogOut,
  Mail,
  ExternalLink,
  RotateCcw,
  MousePointer2,
  Lock,
  Cloud,
  FileJson,
  UserPlus,
  Info,
  Plus,
  Heart,
  ShieldCheck,
  FileText,
  Key
} from "lucide-react";
import { AnalyticsService } from "@/services/analyticsService";
import { UserProfileService, UserProfile } from "@/services/profileService";
import { useCalibration } from "@/hooks/useCalibration";
import { TTSService } from "@/services/ttsService";
import { SettingsService, KeyboardSettings } from "@/services/settingsService";
import { GridService, GridLayout, GridZone } from "@/services/gridService";
import { useTheme } from "@/contexts/ThemeContext";
import { Card } from "@/components/ui/card";
import { motion, AnimatePresence } from "motion/react";

type TabType = "general" | "tracking" | "boards" | "environment" | "privacy" | "caregiver" | "healthcare" | "about";

export function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const { setTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<TabType>("general");
  const [settings, setSettings] = useState<KeyboardSettings>(SettingsService.getSettings());
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [newUserName, setNewUserName] = useState("");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const { offsets, resetToDefaults, mouseMode, setMouseMode } = useCalibration();

  // Privacy stats
  const [privacyStats, setPrivacyStats] = useState<PrivacyStats>(PrivacyManager.getStats());
  
  // Caregiver state
  const [caregiverPass, setCaregiverPass] = useState("");
  const [caregiverUnlocked, setCaregiverUnlocked] = useState(false);

  // Board management state
  const [layouts, setLayouts] = useState<GridLayout[]>([]);
  const [activeLayout, setActiveLayout] = useState<GridLayout | null>(null);
  const [isEditingLayoutName, setIsEditingLayoutName] = useState(false);
  const [tempLayoutName, setTempLayoutName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setVoices(TTSService.getVoices());
    refreshUsers();
    refreshLayouts();
  }, []);

  const refreshLayouts = () => {
    const all = GridService.getLayouts();
    setLayouts(all);
    setActiveLayout(GridService.getActiveLayout());
  };

  const switchToLayout = (id: string) => {
    GridService.setActiveLayout(id);
    refreshLayouts();
  };

  const createNewLayout = () => {
    const layout = GridService.addLayout("My New Board");
    refreshLayouts();
    switchToLayout(layout.id);
  };

  const deleteActiveLayout = () => {
    if (!activeLayout || activeLayout.isDefault) return;
    if (window.confirm(`Delete board "${activeLayout.name}"?`)) {
      GridService.deleteLayout(activeLayout.id);
      refreshLayouts();
    }
  };

  const saveLayoutName = () => {
    if (!activeLayout) return;
    const updated = { ...activeLayout, name: tempLayoutName };
    setActiveLayout(updated);
    GridService.updateLayout(updated);
    setIsEditingLayoutName(false);
    refreshLayouts();
  };

  const updateZone = (id: string, updates: Partial<GridZone>) => {
    if (!activeLayout) return;
    const newZones = activeLayout.zones.map(z => z.id === id ? { ...z, ...updates } : z);
    const updated = { ...activeLayout, zones: newZones };
    setActiveLayout(updated);
    GridService.updateLayout(updated);
  };

  const deleteZone = (id: string) => {
    if (!activeLayout) return;
    if (activeLayout.zones.length <= 1) return;
    const newZones = activeLayout.zones.filter(z => z.id !== id);
    const updated = { ...activeLayout, zones: newZones };
    setActiveLayout(updated);
    GridService.updateLayout(updated);
  };

  const addZone = () => {
    if (!activeLayout || activeLayout.zones.length >= 16) return;
    const colors = ["bg-blue-500", "bg-emerald-500", "bg-purple-500", "bg-amber-500", "bg-rose-500"];
    const newZone: GridZone = {
      id: Math.random().toString(36).substr(2, 9),
      label: "New Zone",
      phrase: "New Phrase",
      icon: "MessageSquare",
      color: colors[Math.floor(Math.random() * colors.length)]
    };
    const updated = { ...activeLayout, zones: [...activeLayout.zones, newZone] };
    setActiveLayout(updated);
    GridService.updateLayout(updated);
  };

  const refreshUsers = () => {
    setUsers(UserProfileService.getUsers());
    setCurrentUser(UserProfileService.getCurrentUser());
  };

  const updateSetting = (key: keyof KeyboardSettings, value: any) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    SettingsService.saveSettings({ [key]: value });
    if (key === "theme") {
      setTheme(value);
    }
    if (key === "language") {
      const langCode = value.split("-")[0];
      i18n.changeLanguage(langCode);
    }
  };

  const handleClearAllData = () => {
    if (confirm("This will permanently delete all your custom boards, users, and settings. Proceed?")) {
      localStorage.clear();
      window.location.reload();
    }
  };

  const handleExportAll = () => {
    const allData = {
      settings: SettingsService.getSettings(),
      users: UserProfileService.getUsers(),
      layouts: localStorage.getItem("eye_speak_layouts") ? JSON.parse(localStorage.getItem("eye_speak_layouts")!) : []
    };
    const blob = new Blob([JSON.stringify(allData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `eyespeak_full_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tabs = [
    { id: "general", label: t("common.settings"), icon: SettingsIcon },
    { id: "tracking", label: "Tracking", icon: Eye },
    { id: "boards", label: "Boards", icon: LayoutGrid },
    { id: "environment", label: "Environment", icon: Globe },
    { id: "privacy", label: t("common.privacy"), icon: ShieldAlert },
    { id: "caregiver", label: t("common.caregiver"), icon: ShieldCheck },
    { id: "healthcare", label: "Healthcare", icon: Activity },
    { id: "about", label: "About", icon: Info },
  ];

  return (
    <div className="flex-1 flex flex-col overflow-hidden max-w-5xl mx-auto w-full p-4 md:p-8 space-y-8">
      {/* Header */}
      <div className="shrink-0 flex items-end justify-between">
        <div>
          <h2 className="text-3xl font-black tracking-tight flex items-center gap-3">
             Settings
          </h2>
          <p className="text-slate-500 font-medium">Personalize your gaze communication system.</p>
        </div>
      </div>

      <div className="flex-1 flex gap-8 overflow-hidden">
        {/* Navigation Sidebar */}
        <nav className="w-64 shrink-0 space-y-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`w-full flex items-center gap-4 px-6 py-4 rounded-3xl text-sm font-bold uppercase tracking-widest transition-all ${
                activeTab === tab.id 
                  ? "bg-primary text-white shadow-lg shadow-primary/20 scale-[1.02]" 
                  : "text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              }`}
            >
              <tab.icon size={20} />
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Tab Content Area */}
        <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-8"
            >
              {/* General Tab */}
              {activeTab === "general" && (
                <div className="space-y-6">
                  {/* Theme & Display */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <Palette size={14} /> Theme & Display
                    </h3>
                    <Card className="p-8 rounded-[3rem] bg-white border-2 border-slate-100 space-y-8">
                       <div className="space-y-4">
                          <label className="text-sm font-bold text-slate-700">Visual Theme</label>
                          <div className="flex gap-4">
                             {[
                               { id: "light", label: "Soft Light", icon: Volume2 },
                               { id: "dark", label: "Deep Dark", icon: Moon },
                               { id: "high-contrast", label: "Contrast", icon: Zap }
                             ].map((t) => (
                               <button 
                                 key={t.id}
                                 onClick={() => updateSetting("theme", t.id)}
                                 className={`flex-1 p-4 rounded-3xl border-2 transition-all flex flex-col items-center gap-2 ${
                                   settings.theme === t.id ? "border-primary bg-primary/5 text-primary" : "border-slate-100 text-slate-400 hover:border-slate-200"
                                 }`}
                               >
                                 <t.icon size={24} />
                                 <span className="text-[10px] font-black uppercase tracking-widest">{t.label}</span>
                               </button>
                             ))}
                          </div>
                       </div>

                       <div className="pt-6 border-t border-slate-100 grid grid-cols-2 gap-8">
                          <div className="space-y-3">
                             <label className="text-sm font-bold text-slate-700">Handedness</label>
                             <select 
                               value={settings.handedness}
                               onChange={(e) => updateSetting("handedness", e.target.value)}
                               className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 outline-none"
                             >
                               <option value="left">Left Preferred</option>
                               <option value="center">Balanced</option>
                               <option value="right">Right Preferred</option>
                             </select>
                          </div>
                          <div className="space-y-3">
                             <label className="text-sm font-bold text-slate-700">Keyboard Layout</label>
                             <select 
                               value={settings.layout}
                               onChange={(e) => updateSetting("layout", e.target.value)}
                               className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 outline-none"
                             >
                               <option value="qwerty">QWERTY (Standard)</option>
                               <option value="abc">ABC (Alphabetical)</option>
                             </select>
                          </div>
                       </div>
                    </Card>
                  </div>

                  {/* Language & Voice */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <Globe size={14} /> Language & Voice
                    </h3>
                    <Card className="p-8 rounded-[3rem] bg-white border-2 border-slate-100 space-y-6">
                        <div className="space-y-3">
                           <label className="text-sm font-bold text-slate-700">{t("settings.language")}</label>
                           <div className="flex gap-2">
                              {[
                                { code: "en-US", label: "EN" },
                                { code: "es-ES", label: "ES" },
                                { code: "hi-IN", label: "HI" },
                                { code: "zh-CN", label: "ZH" }
                              ].map(lang => (
                                <button
                                  key={lang.code}
                                  onClick={() => updateSetting("language", lang.code)}
                                  className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest border-2 transition-all ${
                                    settings.language === lang.code ? "bg-slate-800 text-white border-slate-800" : "border-slate-100 text-slate-400 hover:border-slate-200"
                                  }`}
                                >
                                  {lang.label}
                                </button>
                              ))}
                           </div>
                           <p className="text-[10px] font-medium text-slate-400 italic">
                             Missing your language? <a href="#" className="text-primary hover:underline" onClick={(e) => { e.preventDefault(); alert("Open translation portal..."); }}>Help us translate EyeSpeak.</a>
                           </p>
                        </div>
                        
                        <div className="pt-6 border-t border-slate-100 space-y-6">
                           <div className="flex justify-between items-center">
                              <label className="text-sm font-bold text-slate-700">Voice Profile</label>
                              <button 
                                onClick={() => TTSService.speak("This is a sample of how I will sound.")}
                                className="text-[10px] font-black uppercase tracking-widest text-primary flex items-center gap-2 hover:underline"
                              >
                                <Volume2 size={12} /> Preview Voice
                              </button>
                           </div>
                           <select 
                             value={settings.voice}
                             onChange={(e) => {
                               updateSetting("voice", e.target.value);
                               TTSService.speak("Voice selected.", { voiceName: e.target.value });
                             }}
                             className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 outline-none"
                           >
                             <option value="default">System Default</option>
                             {voices.map(v => (
                               <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>
                             ))}
                           </select>

                           <div className="grid grid-cols-2 gap-8">
                             <div className="space-y-4">
                               <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-400">
                                 <span>Speed</span>
                                 <span>{settings.voiceRate}x</span>
                               </div>
                               <input 
                                 type="range" min="0.5" max="2.0" step="0.1"
                                 value={settings.voiceRate}
                                 onChange={(e) => updateSetting("voiceRate", parseFloat(e.target.value))}
                                 className="w-full h-1.5 bg-slate-100 rounded-full appearance-none cursor-pointer accent-primary"
                               />
                             </div>
                             <div className="space-y-4">
                               <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-400">
                                 <span>Pitch</span>
                                 <span>{settings.voicePitch}x</span>
                               </div>
                               <input 
                                 type="range" min="0.5" max="2.0" step="0.1"
                                 value={settings.voicePitch}
                                 onChange={(e) => updateSetting("voicePitch", parseFloat(e.target.value))}
                                 className="w-full h-1.5 bg-slate-100 rounded-full appearance-none cursor-pointer accent-primary"
                               />
                             </div>
                           </div>
                        </div>
                    </Card>
                  </div>

                  {/* Personal Voice & Cloning */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <User size={14} /> Personal Voice (Premium)
                    </h3>
                    <Card className="p-8 rounded-[3rem] bg-indigo-50 border-2 border-indigo-100 space-y-8">
                       <div className="space-y-6">
                          <div className="flex items-center justify-between">
                             <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-indigo-500 text-white rounded-2xl flex items-center justify-center">
                                   <Cpu size={24} />
                                </div>
                                <div>
                                   <p className="text-sm font-black text-indigo-900">ElevenLabs Voice Cloning</p>
                                   <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Natural human-like voice</p>
                                </div>
                             </div>
                             <button 
                               onClick={() => {
                                 const useEL = localStorage.getItem("use_elevenlabs") === "true";
                                 localStorage.setItem("use_elevenlabs", (!useEL).toString());
                                 alert(`ElevenLabs ${!useEL ? "Enabled" : "Disabled"}`);
                               }}
                               className={`w-12 h-6 rounded-full relative p-1 transition-colors ${localStorage.getItem("use_elevenlabs") === "true" ? "bg-indigo-600" : "bg-slate-200"}`}
                             >
                                <div className={`w-4 h-4 bg-white rounded-full transition-all ${localStorage.getItem("use_elevenlabs") === "true" ? "ml-6" : "ml-0"}`} />
                             </button>
                          </div>

                          <div className="space-y-4">
                             <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-indigo-400">API Key</label>
                                <input 
                                  type="password"
                                  placeholder="elevenlabs_abc123..."
                                  value={localStorage.getItem("elevenlabs_api_key") || ""}
                                  onChange={(e) => localStorage.setItem("elevenlabs_api_key", e.target.value)}
                                  className="w-full bg-white border-2 border-indigo-100 rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:border-indigo-500"
                                />
                             </div>
                             <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-indigo-400">Voice ID</label>
                                <input 
                                  placeholder="Voice ID from ElevenLabs"
                                  value={localStorage.getItem("elevenlabs_voice_id") || ""}
                                  onChange={(e) => localStorage.setItem("elevenlabs_voice_id", e.target.value)}
                                  className="w-full bg-white border-2 border-indigo-100 rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:border-indigo-500"
                                />
                             </div>
                          </div>
                       </div>

                       <div className="pt-8 border-t border-indigo-100 space-y-6">
                           <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center">
                                  <Heart size={24} />
                                </div>
                                <div>
                                  <p className="text-sm font-black text-rose-900">Legacy Voice Phrase</p>
                                  <p className="text-[10px] font-bold text-rose-400 uppercase tracking-widest">Record "I love you" in your actual voice</p>
                                </div>
                              </div>
                              <div className="flex gap-2">
                                <button 
                                  onMouseDown={async () => {
                                    try {
                                      await TTSService.startRecording();
                                      alert("Recording started... release to save.");
                                    } catch (e) {
                                      alert("Microphone access required.");
                                    }
                                  }}
                                  onMouseUp={async () => {
                                    const base64 = await TTSService.stopRecording();
                                    localStorage.setItem("legacy_phrase_iloveyou", base64);
                                    alert("Voice phrase saved!");
                                  }}
                                  className="p-4 bg-rose-500 text-white rounded-2xl hover:scale-105 transition-all"
                                >
                                  <Activity size={20} />
                                </button>
                                {localStorage.getItem("legacy_phrase_iloveyou") && (
                                  <button 
                                    onClick={() => TTSService.playRecorded(localStorage.getItem("legacy_phrase_iloveyou")!)}
                                    className="p-4 bg-white text-rose-500 border-2 border-rose-100 rounded-2xl hover:bg-rose-50"
                                  >
                                    <Volume2 size={20} />
                                  </button>
                                )}
                              </div>
                           </div>
                       </div>
                    </Card>
                  </div>

                  {/* Voice Packs */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                       <Download size={14} /> Voice Packs & Extensions
                    </h3>
                    <Card className="p-8 rounded-[3rem] bg-white border-2 border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
                       <div className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between border border-transparent hover:border-slate-200 transition-all">
                          <div className="flex items-center gap-4">
                             <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
                                <Globe size={18} />
                             </div>
                             <div>
                                <p className="text-sm font-black text-slate-800">High-Definition English</p>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">240 MB • Enhanced Clarity</p>
                             </div>
                          </div>
                          <button onClick={() => alert("Downloading HD English Voice Pack...")} className="p-2 text-primary hover:bg-white rounded-lg transition-all shadow-sm active:scale-95">
                             <Download size={20} />
                          </button>
                       </div>

                       <div className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between border border-transparent hover:border-slate-200 transition-all">
                          <div className="flex items-center gap-4">
                             <div className="w-10 h-10 bg-amber-100 text-amber-600 rounded-xl flex items-center justify-center">
                                <User size={18} />
                             </div>
                             <div>
                                <p className="text-sm font-black text-slate-800">Kid's Playful Voice</p>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">115 MB • Natural Child Tone</p>
                             </div>
                          </div>
                          <button onClick={() => alert("Downloading Kid Playful Voice Pack...")} className="p-2 text-primary hover:bg-white rounded-lg transition-all shadow-sm active:scale-95">
                             <Download size={20} />
                          </button>
                       </div>
                    </Card>
                  </div>
                </div>
              )}

              {/* Tracking Tab */}
              {activeTab === "tracking" && (
                <div className="space-y-6">
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <Cpu size={14} /> Advanced Tracking Options
                    </h3>
                    <Card className="p-8 rounded-[3rem] bg-white border-2 border-slate-100 space-y-8">
                       <div className="flex items-center justify-between">
                          <div className="space-y-1">
                             <p className="text-sm font-bold text-slate-800">Tracking Preference</p>
                             <p className="text-[10px] text-slate-400 font-bold uppercase">Choose how you want to interact</p>
                          </div>
                          <select 
                            value={settings.trackingPreference}
                            onChange={(e) => {
                              const val = e.target.value as any;
                              updateSetting("trackingPreference", val);
                              AnalyticsService.logEvent("tracking_preference_change", { preference: val });
                            }}
                            className="bg-slate-50 border-none rounded-xl px-4 py-2 text-xs font-bold text-slate-700 outline-none"
                          >
                            <option value="eye">Eye Gaze (Standard)</option>
                            <option value="head">Head Pose (Mirrored)</option>
                            <option value="combined">Combined (Hybrid)</option>
                          </select>
                       </div>

                       <div className="pt-6 border-t border-slate-100 space-y-6">
                          <div className="flex items-center justify-between">
                            <div className="space-y-1">
                               <p className="text-sm font-bold text-slate-800">Head Tracking</p>
                               <p className="text-[10px] text-slate-400 font-bold uppercase">Drive UI with head movement</p>
                            </div>
                            <button 
                              onClick={() => updateSetting("headTrackingEnabled", !settings.headTrackingEnabled)}
                              className={`w-12 h-6 rounded-full relative p-1 transition-colors ${settings.headTrackingEnabled ? "bg-primary" : "bg-slate-200"}`}
                            >
                               <div className={`w-4 h-4 bg-white rounded-full transition-all ${settings.headTrackingEnabled ? "ml-6" : "ml-0"}`} />
                            </button>
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="space-y-1">
                               <p className="text-sm font-bold text-slate-800">Mirror Mode</p>
                               <p className="text-[10px] text-slate-400 font-bold uppercase">Reverse left/right for intuitive feel</p>
                            </div>
                            <button 
                              onClick={() => updateSetting("mirrorMode", !settings.mirrorMode)}
                              className={`w-12 h-6 rounded-full relative p-1 transition-colors ${settings.mirrorMode ? "bg-primary" : "bg-slate-200"}`}
                            >
                               <div className={`w-4 h-4 bg-white rounded-full transition-all ${settings.mirrorMode ? "ml-6" : "ml-0"}`} />
                            </button>
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="space-y-1">
                               <p className="text-sm font-bold text-slate-800">Voice Command Backup</p>
                               <p className="text-[10px] text-slate-400 font-bold uppercase">Microphone-based emergency words</p>
                            </div>
                            <button 
                              onClick={() => updateSetting("voiceCommandsEnabled", !settings.voiceCommandsEnabled)}
                              className={`w-12 h-6 rounded-full relative p-1 transition-colors ${settings.voiceCommandsEnabled ? "bg-primary" : "bg-slate-200"}`}
                            >
                               <div className={`w-4 h-4 bg-white rounded-full transition-all ${settings.voiceCommandsEnabled ? "ml-6" : "ml-0"}`} />
                            </button>
                          </div>
                       </div>
                    </Card>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <Clock size={14} /> Sensitivity & Calibration
                    </h3>
                    <Card className="p-8 rounded-[3rem] bg-slate-900 border-none text-white space-y-8">
                       <div className="space-y-6">
                          <div className="flex justify-between items-center">
                             <div>
                                <p className="text-sm font-bold">Dwell Selection Time</p>
                                <p className="text-[10px] uppercase font-bold text-white/40 tracking-widest">How long to gaze for selection</p>
                             </div>
                             <div className="text-2xl font-black text-primary">{settings.dwellTime}ms</div>
                          </div>
                          <input 
                            type="range" min="400" max="3000" step="100" 
                            value={settings.dwellTime} 
                            onChange={(e) => updateSetting("dwellTime", parseInt(e.target.value))}
                            className="w-full h-2 bg-white/10 rounded-full appearance-none cursor-pointer accent-primary"
                          />
                       </div>

                       <div className="pt-8 border-t border-white/5 space-y-6">
                          <div className="flex justify-between items-center">
                             <div>
                                <p className="text-sm font-bold">Blink Sensitivity</p>
                                <p className="text-[10px] uppercase font-bold text-white/40 tracking-widest">Speed of blink detection</p>
                             </div>
                             <div className="text-2xl font-black text-primary">{settings.blinkSensitivity}%</div>
                          </div>
                          <input 
                            type="range" min="10" max="100" step="5" 
                            value={settings.blinkSensitivity}
                            onChange={(e) => updateSetting("blinkSensitivity", parseInt(e.target.value))}
                            className="w-full h-2 bg-white/10 rounded-full appearance-none cursor-pointer accent-primary"
                          />
                       </div>
                    </Card>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <Cpu size={14} /> System Calibration
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                       <Card className="p-6 rounded-[2.5rem] bg-white border-2 border-slate-100 flex items-center justify-between">
                          <div className="flex items-center gap-4">
                             <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center">
                                <MousePointer2 size={24} />
                             </div>
                             <div>
                                <p className="text-sm font-black">Simulation Mode</p>
                                <p className="text-[10px] font-bold text-slate-400">Use mouse for gaze</p>
                             </div>
                          </div>
                          <button 
                            onClick={() => setMouseMode(!mouseMode)}
                            className={`w-12 h-6 rounded-full relative p-1 transition-colors ${mouseMode ? "bg-emerald-500" : "bg-slate-200"}`}
                          >
                            <div className={`w-4 h-4 bg-white rounded-full transition-all ${mouseMode ? "ml-6" : "ml-0"}`} />
                          </button>
                       </Card>

                       <Card className="p-6 rounded-[2.5rem] bg-white border-2 border-slate-100 flex items-center justify-between">
                          <div className="flex items-center gap-4">
                             <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center">
                                <RotateCcw size={24} />
                             </div>
                             <div>
                                <p className="text-sm font-black">Reset Calibration</p>
                                <p className="text-[10px] font-bold text-slate-400">Clear all focus offsets</p>
                             </div>
                          </div>
                          <button 
                            onClick={() => {
                              resetToDefaults();
                              alert("Calibration offsets reset to zero.");
                            }}
                            className="p-3 bg-slate-50 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                          >
                             <Trash2 size={20} />
                          </button>
                       </Card>
                    </div>
                  </div>
                </div>
              )}

              {/* Boards Tab */}
              {activeTab === "boards" && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                       <LayoutGrid size={14} /> Speech Board Management
                    </h3>
                    <div className="flex gap-2">
                       <button onClick={createNewLayout} className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all">
                          <Plus size={14} /> New Board
                       </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {layouts.map(l => (
                      <button
                        key={l.id}
                        onClick={() => switchToLayout(l.id)}
                        className={`px-5 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${
                          activeLayout?.id === l.id ? "bg-slate-800 text-white shadow-xl" : "bg-white text-slate-400 hover:text-slate-600 border border-slate-100"
                        }`}
                      >
                        {l.name}
                      </button>
                    ))}
                  </div>

                  {activeLayout && (
                    <Card className="p-8 rounded-[3rem] bg-white border-2 border-slate-100 space-y-8">
                       <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                             {isEditingLayoutName ? (
                               <div className="flex items-center gap-2">
                                  <input 
                                    value={tempLayoutName}
                                    onChange={(e) => setTempLayoutName(e.target.value)}
                                    autoFocus
                                    className="bg-slate-50 px-4 py-2 rounded-xl font-bold text-slate-700 outline-none"
                                  />
                                  <button onClick={saveLayoutName} className="p-2 bg-emerald-500 text-white rounded-xl text-xs font-bold">Save</button>
                               </div>
                             ) : (
                               <>
                                 <h4 className="text-2xl font-black text-slate-800">{activeLayout.name}</h4>
                                 <button onClick={() => { setTempLayoutName(activeLayout.name); setIsEditingLayoutName(true); }} className="text-slate-300 hover:text-primary">
                                    <RotateCcw size={16} />
                                 </button>
                               </>
                             )}
                          </div>
                          {!activeLayout.isDefault && (
                             <button onClick={deleteActiveLayout} className="text-rose-500 text-[10px] font-black uppercase tracking-widest hover:underline">Delete Board</button>
                          )}
                       </div>

                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                          {activeLayout.zones.map((zone) => (
                             <div key={zone.id} className="bg-slate-50 rounded-2xl p-4 flex items-center gap-4 group">
                                <div className={`w-10 h-10 ${zone.color} rounded-xl flex items-center justify-center text-white shrink-0`}>
                                   <MessageSquare size={18} />
                                </div>
                                <div className="flex-1 space-y-1">
                                   <input 
                                     value={zone.label}
                                     onChange={(e) => updateZone(zone.id, { label: e.target.value })}
                                     className="w-full bg-transparent border-none text-sm font-black text-slate-700 outline-none"
                                   />
                                   <input 
                                     value={zone.phrase}
                                     onChange={(e) => updateZone(zone.id, { phrase: e.target.value })}
                                     className="w-full bg-transparent border-none text-[10px] font-medium text-slate-400 outline-none"
                                   />
                                </div>
                                <button onClick={() => deleteZone(zone.id)} className="text-slate-200 hover:text-rose-500 transition-colors">
                                   <Trash2 size={16} />
                                </button>
                             </div>
                          ))}
                          {activeLayout.zones.length < 16 && (
                             <button onClick={addZone} className="border-2 border-dashed border-slate-200 rounded-2xl p-4 flex items-center justify-center gap-2 text-slate-300 hover:border-primary hover:text-primary transition-all">
                                <Plus size={18} /> Add Zone
                             </button>
                          )}
                       </div>
                    </Card>
                  )}
                </div>
              )}

              {/* Environment Tab */}
              {activeTab === "environment" && (
                <div className="space-y-6">
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <Activity size={14} /> Smart Adaptation
                    </h3>
                    <Card className="p-8 rounded-[3rem] bg-white border-2 border-slate-100 space-y-8">
                       <div className="flex items-center justify-between">
                          <div className="space-y-1">
                             <p className="text-sm font-bold text-slate-800">Automatic Brightness</p>
                             <p className="text-[10px] text-slate-400 font-bold uppercase">Adjust UI contrast based on room light</p>
                          </div>
                          <button 
                            onClick={() => updateSetting("brightnessEnabled", !settings.brightnessEnabled)}
                            className={`w-12 h-6 rounded-full relative p-1 transition-colors ${settings.brightnessEnabled ? "bg-primary" : "bg-slate-200"}`}
                          >
                             <div className={`w-4 h-4 bg-white rounded-full transition-all ${settings.brightnessEnabled ? "ml-6" : "ml-0"}`} />
                          </button>
                       </div>

                       <div className="pt-6 border-t border-slate-100 space-y-6">
                          <div className="space-y-3">
                             <label className="text-sm font-bold text-slate-700">Use Case Configuration</label>
                             <div className="flex gap-2">
                               {["default", "bed", "wheelchair"].map(mode => (
                                 <button
                                   key={mode}
                                   onClick={() => updateSetting("useCaseMode", mode as any)}
                                   className={`flex-1 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest border-2 transition-all ${
                                     settings.useCaseMode === mode ? "bg-slate-800 text-white border-slate-800" : "bg-slate-50 text-slate-400 border-transparent hover:border-slate-200"
                                   }`}
                                 >
                                   {mode}
                                 </button>
                               ))}
                             </div>
                          </div>

                          <div className="space-y-3">
                             <label className="text-sm font-bold text-slate-700">Environment Preset</label>
                             <div className="flex gap-2">
                               {["auto", "room-a", "room-b"].map(preset => (
                                 <button
                                   key={preset}
                                   onClick={() => updateSetting("environmentPreset", preset as any)}
                                   className={`flex-1 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest border-2 transition-all ${
                                     settings.environmentPreset === preset ? "bg-blue-600 text-white border-blue-600" : "bg-slate-50 text-slate-400 border-transparent hover:border-slate-200"
                                   }`}
                                 >
                                   {preset}
                                 </button>
                               ))}
                             </div>
                          </div>
                       </div>
                    </Card>
                  </div>
                </div>
              )}

              {/* Healthcare Tab */}
              {activeTab === "healthcare" && (
                <div className="space-y-6">
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <ShieldCheck size={14} /> Clinical Connectivity
                    </h3>
                    <Card className="p-8 rounded-[3rem] bg-white border-2 border-slate-100 space-y-8">
                       <div className="p-6 bg-slate-50 rounded-[2rem] space-y-4">
                          <div className="flex items-center gap-4">
                             <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center">
                                <FileText size={24} />
                             </div>
                             <div>
                                <p className="text-sm font-black text-slate-800">Speech Therapy Export</p>
                                <p className="text-[10px] text-slate-400 font-bold uppercase">Generate PDF logs for clinicians</p>
                             </div>
                          </div>
                          <button 
                            onClick={async () => {
                              const { jsPDF } = await import("jspdf");
                              const doc = new jsPDF();
                              doc.setFontSize(20);
                              doc.text("EyeSpeak Communication Log", 10, 20);
                              doc.setFontSize(10);
                              doc.text(`Patient: ${currentUser?.name || "Guest"}`, 10, 30);
                              doc.text(`Generated: ${new Date().toLocaleString()}`, 10, 35);
                              doc.text("Recent Activity:", 10, 50);
                              // Dummy log entries for demo
                              doc.text("- 09:12 AM: 'Can you help me?'", 10, 60);
                              doc.text("- 09:45 AM: 'Thank you'", 10, 70);
                              doc.save("eyespeak_clinical_log.pdf");
                            }}
                            className="w-full py-4 bg-emerald-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:scale-[1.02] transition-all shadow-lg shadow-emerald-600/20"
                          >
                             Export PDF Report
                          </button>
                       </div>
                    </Card>
                  </div>
                </div>
              )}

              {/* Privacy Tab */}
              {activeTab === "privacy" && (
                <div className="space-y-8">
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                       <Lock size={14} /> {t("privacy.data_stats")}
                    </h3>
                    <Card className="p-8 rounded-[3rem] bg-white border-2 border-slate-100 space-y-8">
                        <div className="grid grid-cols-2 gap-4">
                           <div className="p-6 bg-slate-50 rounded-[2.5rem] space-y-1">
                              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t("privacy.size")}</p>
                              <p className="text-2xl font-black text-slate-800">{privacyStats.dataSize}</p>
                           </div>
                           <div className="p-6 bg-slate-50 rounded-[2.5rem] space-y-1">
                              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t("privacy.last_cleared")}</p>
                              <p className="text-sm font-black text-slate-800">{privacyStats.lastCleared === "Never" ? privacyStats.lastCleared : new Date(privacyStats.lastCleared).toLocaleDateString()}</p>
                           </div>
                        </div>

                        <div className="pt-8 border-t border-slate-100 space-y-4">
                           <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className={`w-12 h-12 ${settings.localOnly ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-400"} rounded-2xl flex items-center justify-center`}>
                                  <ShieldCheck size={24} />
                                </div>
                                <div className="space-y-1">
                                  <p className="text-sm font-bold text-slate-800">{t("privacy.local_only")}</p>
                                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">{t("privacy.local_only_desc")}</p>
                                </div>
                              </div>
                              <button 
                                onClick={() => updateSetting("localOnly", !settings.localOnly)}
                                className={`w-12 h-6 rounded-full relative p-1 transition-colors ${settings.localOnly ? "bg-emerald-500" : "bg-slate-200"}`}
                              >
                                <div className={`w-4 h-4 bg-white rounded-full transition-all ${settings.localOnly ? "ml-6" : "ml-0"}`} />
                              </button>
                           </div>
                        </div>

                        <div className="pt-8 border-t border-slate-100 space-y-6">
                           <div className="flex items-center justify-between">
                              <div className="space-y-1">
                                 <p className="text-sm font-bold text-slate-800">HIPAA Compliance Mode</p>
                                 <p className="text-[10px] text-slate-400 font-bold uppercase">Stricter logging, restricted data share</p>
                              </div>
                              <button 
                                onClick={() => updateSetting("hipaaCompliance", !settings.hipaaCompliance)}
                                className={`w-12 h-6 rounded-full relative p-1 transition-colors ${settings.hipaaCompliance ? "bg-blue-600" : "bg-slate-200"}`}
                              >
                                 <div className={`w-4 h-4 bg-white rounded-full transition-all ${settings.hipaaCompliance ? "ml-6" : "ml-0"}`} />
                              </button>
                           </div>

                           <div className="grid grid-cols-2 gap-4">
                              <button 
                                onClick={handleExportAll}
                                className="flex items-center justify-center gap-3 p-4 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all"
                              >
                                {settings.hipaaCompliance ? <Lock size={16} /> : <Download size={16} />} 
                                {settings.hipaaCompliance ? "Restricted Export" : t("privacy.export_data")}
                              </button>
                              <button 
                                onClick={() => {
                                  const input = document.createElement("input");
                                  input.type = "file";
                                  input.accept = ".json";
                                  input.onchange = (e: any) => {
                                    const file = e.target.files[0];
                                    if (file) PrivacyManager.importData(file);
                                  };
                                  input.click();
                                }}
                                className="flex items-center justify-center gap-3 p-4 bg-white border-2 border-slate-100 text-slate-800 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all"
                              >
                                 <Upload size={16} /> {t("privacy.import_data")}
                              </button>
                           </div>
                        </div>

                        <div className="pt-8 border-t border-rose-100">
                           <button 
                             onClick={() => {
                               if (confirm(t("privacy.clear_warning"))) {
                                 PrivacyManager.clearAllData();
                               }
                             }}
                             className="w-full py-4 text-center text-rose-500 font-black uppercase tracking-[0.2em] text-[10px] hover:bg-rose-50 rounded-2xl transition-all"
                           >
                              {t("privacy.clear_data")}
                           </button>
                        </div>
                    </Card>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                       <FileText size={14} /> {t("privacy.report")}
                    </h3>
                    <Card className="p-8 rounded-[3rem] bg-slate-50 border-none text-slate-600">
                       <div className="whitespace-pre-line text-sm font-medium leading-relaxed">
                          {PrivacyManager.generatePrivacyReport()}
                       </div>
                    </Card>
                  </div>
                </div>
              )}

              {/* Caregiver Tab */}
              {activeTab === "caregiver" && (
                <div className="space-y-8">
                  {!caregiverUnlocked ? (
                    <div className="flex flex-col items-center justify-center py-20 space-y-8">
                       <div className="w-24 h-24 bg-indigo-100 text-indigo-600 rounded-[2.5rem] flex items-center justify-center shadow-xl">
                          <Lock size={48} />
                       </div>
                       <div className="text-center space-y-2">
                          <h4 className="text-2xl font-black text-slate-800">{t("caregiver.mode_title")}</h4>
                          <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">{t("caregiver.password_protect")}</p>
                       </div>
                       <div className="w-full max-w-sm space-y-4">
                          <input 
                            type="password"
                            placeholder={t("caregiver.enter_password")}
                            value={caregiverPass}
                            onChange={(e) => setCaregiverPass(e.target.value)}
                            className="w-full bg-white border-2 border-slate-100 rounded-3xl px-6 py-4 text-center text-lg font-black tracking-widest outline-none focus:border-indigo-500 transition-all"
                          />
                          <button 
                            onClick={() => {
                               if (CaregiverService.verifyPassword(caregiverPass)) {
                                  setCaregiverUnlocked(true);
                               } else {
                                  alert("Invalid Password");
                               }
                            }}
                            className="w-full py-4 bg-indigo-600 text-white rounded-3xl font-black uppercase tracking-widest shadow-lg shadow-indigo-200 hover:scale-[1.02] transition-all"
                          >
                             Unlock Dashboard
                          </button>
                          {!CaregiverService.hasPassword() && (
                             <p className="text-center text-[10px] font-bold text-slate-400">No password set. Click unlock to proceed.</p>
                          )}
                       </div>
                    </div>
                  ) : (
                    <div className="space-y-8">
                       <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                             <div className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center">
                                <ShieldCheck size={24} />
                             </div>
                             <div>
                                <h4 className="text-xl font-black text-slate-800">{t("caregiver.mode_title")} Dashboard</h4>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active session monitoring</p>
                             </div>
                          </div>
                          <button 
                            onClick={() => setCaregiverUnlocked(false)}
                            className="flex items-center gap-2 px-4 py-2 text-slate-400 hover:text-slate-600 font-bold text-xs"
                          >
                             <LogOut size={16} /> Lock
                          </button>
                       </div>

                       <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-4">
                             <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                <Activity size={14} /> {t("caregiver.recommendations")}
                             </h3>
                             <Card className="p-8 rounded-[3rem] bg-indigo-50 border-2 border-indigo-100 space-y-4">
                                {CaregiverService.getStruggleRecommendations().map((rec, i) => (
                                   <div key={i} className="flex gap-4 p-4 bg-white rounded-2xl border border-indigo-100">
                                      <div className="w-8 h-8 bg-amber-100 text-amber-600 rounded-lg flex items-center justify-center shrink-0">
                                         <Zap size={16} />
                                      </div>
                                      <p className="text-sm font-medium text-slate-700">{rec}</p>
                                   </div>
                                ))}
                                {CaregiverService.getStruggleRecommendations().length === 0 && (
                                   <p className="text-sm font-bold text-indigo-400 text-center py-4">No struggle patterns detected yet.</p>
                                )}
                             </Card>
                          </div>

                          <div className="space-y-4">
                             <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                <Clock size={14} /> {t("caregiver.daily_goals")}
                             </h3>
                             <Card className="p-8 rounded-[3rem] bg-white border-2 border-slate-100 space-y-6">
                                <div className="space-y-2">
                                   <div className="flex justify-between text-sm font-bold">
                                      <span>Session Time</span>
                                      <span>45 / 60 min</span>
                                   </div>
                                   <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                      <div className="w-3/4 h-full bg-emerald-500" />
                                   </div>
                                </div>
                                <div className="space-y-2">
                                   <div className="flex justify-between text-sm font-bold">
                                      <span>Communication Volume</span>
                                      <span>12 phrases</span>
                                   </div>
                                   <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                      <div className="w-1/2 h-full bg-blue-500" />
                                   </div>
                                </div>
                             </Card>
                          </div>
                       </div>

                       <div className="space-y-4">
                          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                             <Clock size={14} /> {t("caregiver.history_log")}
                          </h3>
                          <Card className="p-0 rounded-[3rem] bg-white border-2 border-slate-100 overflow-hidden">
                             <div className="max-h-[300px] overflow-y-auto custom-scrollbar">
                                <table className="w-full text-left">
                                   <thead className="bg-slate-50 sticky top-0">
                                      <tr>
                                         <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Time</th>
                                         <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Mode</th>
                                         <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Phrase</th>
                                      </tr>
                                   </thead>
                                   <tbody className="divide-y divide-slate-50">
                                      {CaregiverService.getHistory().map((log) => (
                                         <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-8 py-4 text-[10px] font-bold text-slate-400">{new Date(log.timestamp).toLocaleTimeString()}</td>
                                            <td className="px-8 py-4">
                                               <span className="px-2 py-1 bg-slate-100 rounded text-[8px] font-black uppercase tracking-widest text-slate-500">{log.mode}</span>
                                            </td>
                                            <td className="px-8 py-4 text-sm font-bold text-slate-700">{log.text}</td>
                                         </tr>
                                      ))}
                                   </tbody>
                                </table>
                             </div>
                          </Card>
                       </div>

                       <div className="flex justify-center pt-8">
                          <button 
                            onClick={() => {
                               const report = CaregiverService.generateMedicalReport();
                               const data = JSON.stringify(report, null, 2);
                               const blob = new Blob([data], { type: "application/json" });
                               const url = URL.createObjectURL(blob);
                               const a = document.createElement("a");
                               a.href = url;
                               a.download = `medical_report_${report.patientId}.json`;
                               a.click();
                            }}
                            className="flex items-center gap-3 px-8 py-4 bg-slate-900 text-white rounded-3xl font-black uppercase tracking-widest shadow-xl"
                          >
                             <Download size={20} /> {t("caregiver.export_medical")}
                          </button>
                       </div>
                    </div>
                  )}
                </div>
              )}

              {/* About Tab */}
              {activeTab === "about" && (                <div className="space-y-8">
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                       <HelpCircle size={14} /> System Information
                    </h3>
                    <Card className="p-8 rounded-[3rem] bg-white border-2 border-slate-100 overflow-hidden relative">
                        <div className="absolute top-0 right-0 p-8 text-slate-50">
                           <SettingsIcon size={160} />
                        </div>
                        
                        <div className="relative z-10 space-y-8">
                           <div className="flex items-center gap-4">
                              <div className="w-16 h-16 bg-primary text-white rounded-[2rem] flex items-center justify-center shadow-2xl shadow-primary/40">
                                 <Eye size={36} />
                              </div>
                              <div>
                                 <h4 className="text-3xl font-black tracking-tighter">EyeSpeak Pro</h4>
                                 <p className="text-sm font-bold text-slate-400 uppercase tracking-[0.3em]">Version 1.0.42-stable</p>
                              </div>
                           </div>

                           <div className="grid grid-cols-2 gap-4">
                              <button 
                                onClick={() => alert("Starting interactive tutorial...")}
                                className="p-6 bg-slate-50 rounded-3xl text-left space-y-2 hover:bg-slate-100 transition-all border border-transparent hover:border-slate-200"
                              >
                                 <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center">
                                    <Activity size={20} />
                                 </div>
                                 <p className="text-sm font-black">Interactive Tutorial</p>
                                 <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Restart onboarding flow</p>
                              </button>

                              <button className="p-6 bg-slate-50 rounded-3xl text-left space-y-2 hover:bg-slate-100 transition-all border border-transparent hover:border-slate-200">
                                 <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
                                    <Mail size={20} />
                                 </div>
                                 <p className="text-sm font-black">Technical Support</p>
                                 <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Contact our team</p>
                              </button>
                           </div>

                           <div className="pt-8 border-t border-slate-100 space-y-4">
                              <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-slate-400">
                                 <span>Open Source Components</span>
                                 <span className="flex items-center gap-1">Compliance v2 <ExternalLink size={10} /></span>
                              </div>
                              <p className="text-[11px] leading-relaxed text-slate-500 font-medium italic">
                                EyeSpeak is designed for accessibility. Your data stays on your device. We use browser-based machine learning for privacy-first gaze tracking.
                              </p>
                           </div>
                        </div>
                    </Card>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
