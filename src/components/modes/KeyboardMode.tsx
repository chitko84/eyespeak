import React, { useState, useMemo, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import * as LucideIcons from "lucide-react";
import { GazePoint } from "@/types";
import { useZoneSelection } from "@/hooks/useZoneSelection";
import { TTSService } from "@/services/ttsService";
import { AnalyticsService } from "@/services/analyticsService";
import { SentenceService } from "@/services/sentenceService";
import { useGazeTyping } from "@/hooks/useGazeTyping";
import { SettingsService, KeyboardSettings } from "@/services/settingsService";

import { SessionService } from "@/services/sessionService";
import { KeyboardKey } from "./KeyboardKey";

const { Delete, Volume2, XCircle, Grid, Space, Zap, HelpCircle, Info, ChevronRight, Heart } = LucideIcons;



interface KeyboardModeProps {
  gazePoint: GazePoint | null;
  isBlinking?: boolean;
  onModeSwitch?: () => void;
}

interface KeyConfig {
  label: string;
  value: string;
  type: "char" | "action" | "phrase";
  size?: "normal" | "large" | "extra";
  icon?: string;
}

const QUERTY_ROWS: KeyConfig[][] = [
  [
    { label: "Q", value: "Q", type: "char" },
    { label: "W", value: "W", type: "char" },
    { label: "E", value: "E", type: "char", size: "large" },
    { label: "R", value: "R", type: "char" },
    { label: "T", value: "T", type: "char", size: "large" },
    { label: "Y", value: "Y", type: "char" },
    { label: "U", value: "U", type: "char" },
    { label: "I", value: "I", type: "char", size: "large" },
    { label: "O", value: "O", type: "char", size: "large" },
    { label: "P", value: "P", type: "char" },
  ],
  [
    { label: "A", value: "A", type: "char", size: "large" },
    { label: "S", value: "S", type: "char" },
    { label: "D", value: "D", type: "char" },
    { label: "F", value: "F", type: "char" },
    { label: "G", value: "G", type: "char" },
    { label: "H", value: "H", type: "char" },
    { label: "J", value: "J", type: "char" },
    { label: "K", value: "K", type: "char" },
    { label: "L", value: "L", type: "char" },
  ],
  [
    { label: "Z", value: "Z", type: "char" },
    { label: "X", value: "X", type: "char" },
    { label: "C", value: "C", type: "char" },
    { label: "V", value: "V", type: "char" },
    { label: "B", value: "B", type: "char" },
    { label: "N", value: "N", type: "char", size: "large" },
    { label: "M", value: "M", type: "char" },
    { label: "BKSP", value: "backspace", type: "action", icon: "Delete" },
  ]
];

const ABC_ROWS: KeyConfig[][] = [
  [
    { label: "A", value: "A", type: "char", size: "large" },
    { label: "B", value: "B", type: "char" },
    { label: "C", value: "C", type: "char" },
    { label: "D", value: "D", type: "char" },
    { label: "E", value: "E", type: "char", size: "large" },
    { label: "F", value: "F", type: "char" },
    { label: "G", value: "G", type: "char" },
    { label: "H", value: "H", type: "char" },
  ],
  [
    { label: "I", value: "I", type: "char", size: "large" },
    { label: "J", value: "J", type: "char" },
    { label: "K", value: "K", type: "char" },
    { label: "L", value: "L", type: "char" },
    { label: "M", value: "M", type: "char" },
    { label: "N", value: "N", type: "char", size: "large" },
    { label: "O", value: "O", type: "char", size: "large" },
    { label: "P", value: "P", type: "char" },
  ],
  [
    { label: "Q", value: "Q", type: "char" },
    { label: "R", value: "R", type: "char" },
    { label: "S", value: "S", type: "char" },
    { label: "T", value: "T", type: "char", size: "large" },
    { label: "U", value: "U", type: "char" },
    { label: "V", value: "V", type: "char" },
    { label: "W", value: "W", type: "char" },
    { label: "BKSP", value: "backspace", type: "action", icon: "Delete" },
  ],
  [
    { label: "X", value: "X", type: "char" },
    { label: "Y", value: "Y", type: "char" },
    { label: "Z", value: "Z", type: "char" },
    { label: ".", value: ".", type: "char" },
    { label: ",", value: ",", type: "char" },
    { label: "?", value: "?", type: "char" },
    { label: "!", value: "!", type: "char" },
  ]
];

const ACTION_ROW: KeyConfig[] = [
  { label: "QUICK", value: "quick", type: "action", icon: "Zap", size: "large" },
  { label: "MODE", value: "switch", type: "action", icon: "Grid", size: "large" },
  { label: "CLEAR", value: "clear", type: "action", icon: "XCircle" },
  { label: "SPACE", value: " ", type: "char", icon: "Space", size: "extra" },
  { label: "SPEAK", value: "speak", type: "action", icon: "Volume2", size: "extra" },
];

const MEDICAL_KEYS: KeyConfig[] = [
  { label: "NURSE", value: "Call nurse please", type: "phrase", icon: "Activity", size: "large" },
  { label: "PAIN", value: "I am in pain", type: "phrase", icon: "Zap", size: "large" },
  { label: "HELP", value: "I need help", type: "phrase", icon: "Info", size: "large" }
];

export function KeyboardMode({ gazePoint, isBlinking = false, onModeSwitch }: KeyboardModeProps) {
  const { text, suggestions, quickPhrases, typingSpeed, handleKey, clear } = useGazeTyping();
  const [showQuickPhrases, setShowQuickPhrases] = useState(false);
  const [showFavorites, setShowFavorites] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [tutorialStep, setTutorialStep] = useState<number | null>(null);
  const [settings, setSettings] = useState<KeyboardSettings>(SettingsService.getSettings());
  const [favorites, setFavorites] = useState(SentenceService.getFavorites());

  const containerRef = useRef<HTMLDivElement>(null);
  const keyRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lastActiveIndex = useRef<number>(-1);

  const keyboardRows = useMemo(() => {
    let rows = settings.layout === "abc" ? [...ABC_ROWS] : [...QUERTY_ROWS];
    
    // Add medical keys row if enabled
    if (settings.medicalMode) {
      rows.unshift(MEDICAL_KEYS);
    }
    
    // Add favorites button to action row
    const finalActionRow = ACTION_ROW.map(k => {
      if (k.value === "switch") {
        return { ...k, label: "FAVS", value: "favs", icon: "Heart" };
      }
      return k;
    });

    // Actually let's just insert it and keep mode switch
    const enhancedActionRow = [...ACTION_ROW];
    enhancedActionRow.splice(2, 0, { label: "FAVS", value: "favs", type: "action", icon: "Heart", size: "large" });
    
    rows.push(enhancedActionRow);
    return rows;
  }, [settings.layout, settings.medicalMode]);

  const allLayoutKeys = useMemo(() => keyboardRows.flat(), [keyboardRows]);

  // We need to manage keys dynamically if we want to support switching to quick phrases
  const currentKeys = useMemo(() => {
    if (showQuickPhrases) {
      return [
        ...quickPhrases.map((p, i) => ({ label: p, value: p, type: "phrase" as const, size: "extra" as const })),
        { label: "BACK", value: "back_to_keys", type: "action" as const, icon: "Grid", size: "extra" as const }
      ];
    }
    if (showFavorites) {
      return [
        ...favorites.map((f, i) => ({ label: f.text, value: f.text, type: "phrase" as const, size: "extra" as const })),
        { label: "BACK", value: "back_to_keys", type: "action" as const, icon: "Grid", size: "extra" as const }
      ];
    }
    return allLayoutKeys;
  }, [showQuickPhrases, showFavorites, quickPhrases, favorites, allLayoutKeys]);

  const activeIndex = useMemo(() => {
    if (!gazePoint || !containerRef.current) return -1;
    
    const container = containerRef.current.getBoundingClientRect();
    const x = container.left + gazePoint.x * container.width;
    const y = container.top + gazePoint.y * container.height;

    const visibleKeyCount = currentKeys.length;

    for (let i = 0; i < visibleKeyCount; i++) {
      const el = keyRefs.current[i];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        return i;
      }
    }
    return -1;
  }, [gazePoint, currentKeys, settings.handedness]);

  useEffect(() => {
    const autoSave = setInterval(() => {
      SessionService.saveSession("keyboard", text);
    }, 5000);

    return () => {
      clearInterval(autoSave);
    };
  }, [text]);

  // Audio feedback on dwell start
  useEffect(() => {
    if (settings.audioFeedback && activeIndex !== -1 && activeIndex !== lastActiveIndex.current) {
      const key = currentKeys[activeIndex];
      if (key) {
        TTSService.speak(key.label);
      }
    }
    lastActiveIndex.current = activeIndex;
  }, [activeIndex, settings.audioFeedback, currentKeys]);

  const handleKeySelect = (index: number) => {
    const key = currentKeys[index];
    if (!key) return;

    if (key.value === "speak") {
      if (text) {
        TTSService.speak(text);
        AnalyticsService.logPhrase(text, "keyboard");
        SentenceService.addToHistory(text);
      }
    } else if (key.value === "favs") {
      setShowFavorites(true);
      setShowQuickPhrases(false);
      setFavorites(SentenceService.getFavorites());
    } else if (key.value === "quick") {
      setShowQuickPhrases(true);
      setShowFavorites(false);
    } else if (key.value === "back_to_keys") {
      setShowQuickPhrases(false);
      setShowFavorites(false);
    } else if (key.value === "switch") {
      onModeSwitch?.();
    } else if (key.type === "phrase") {
      // Direct speech for favorites OR adding to input message for quick phrases
      if (showFavorites) {
        TTSService.speak(key.value);
        SentenceService.addToHistory(key.value);
        setShowFavorites(false);
      } else {
        handleKey(key.value, "phrase");
        setShowQuickPhrases(false);
      }
      if (tutorialStep !== null) setTutorialStep(null);
    } else {
      handleKey(key.value, key.type as any);
      if (tutorialStep === 0 && key.value === "H") setTutorialStep(1);
      else if (tutorialStep === 1 && key.value === "I") {
        setTutorialStep(null);
        SettingsService.saveSettings({ tutorialCompleted: true });
        setSettings(prev => ({ ...prev, tutorialCompleted: true }));
      }
    }
  };

  const selectionMode = (localStorage.getItem("eye_speak_selection_mode") as any) || "both";

  const { progress, blinkDetected } = useZoneSelection({
    activeIndex,
    isBlinking,
    selectionMode,
    threshold: 1500, // Keyboard needs a bit more dwell time to avoid errors
    onSelect: handleKeySelect
  });

  return (
    <div 
      ref={containerRef} 
      className={`flex-1 flex flex-col p-6 gap-6 overflow-hidden ${settings.highContrast ? "bg-black" : "bg-slate-50"}`}
      role="application"
      aria-label="Eye-controlled keyboard"
    >
      {/* Header with Stats & Suggestions */}
      {(!showQuickPhrases && !showFavorites) && (
        <div className="flex justify-between items-center px-4">
          <div className="flex items-center gap-4">
            <div className={`flex items-center gap-2 ${settings.highContrast ? "text-white" : "text-slate-400"} font-black text-[10px] uppercase tracking-widest`}>
              <LucideIcons.Zap size={14} className="text-amber-500" />
              <span>{typingSpeed} CPM</span>
            </div>
            <button 
              onClick={() => setShowHelp(true)}
              className={`${settings.highContrast ? "text-yellow-400" : "text-primary"} hover:scale-110 transition-transform`}
              aria-label="Help"
            >
              <HelpCircle size={24} />
            </button>
          </div>
          <div className="flex gap-2">
            {suggestions.map((s, i) => (
              <motion.button 
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={() => handleKey(s, "suggestion")}
                className={`px-4 py-2 border-2 rounded-xl text-xs font-black uppercase tracking-widest shadow-sm transition-all
                  ${settings.highContrast ? "bg-black border-yellow-400 text-yellow-400 hover:bg-yellow-400 hover:text-black" : "bg-white border-slate-100 text-slate-600 hover:border-primary/20 hover:text-primary"}
                `}
                aria-label={`Suggestion: ${s}`}
              >
                {s}
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* Display Area */}
      <div className={`rounded-[2rem] p-8 shadow-sm border min-h-[120px] flex items-center relative overflow-hidden ${settings.highContrast ? "bg-black border-yellow-400" : "bg-white border-slate-200"}`}>
        <div className={`text-4xl font-medium break-all leading-tight ${settings.highContrast ? "text-yellow-400" : "text-slate-800"}`}>
          {showFavorites ? "Select favorite sentence" : showQuickPhrases ? "Select quick phrase" : text || <span className={settings.highContrast ? "text-slate-700" : "text-slate-300"}>Start typing...</span>}
          {(!showQuickPhrases && !showFavorites) && (
            <motion.span 
              animate={{ opacity: [1, 0] }} 
              transition={{ repeat: Infinity, duration: 0.8 }}
              className={`inline-block w-1 h-10 ${settings.highContrast ? "bg-yellow-400" : "bg-primary"} ml-1 align-middle`}
            />
          )}
        </div>
        
        {(!showQuickPhrases && !showFavorites && text) && (
          <button 
            onClick={() => clear()}
            className="absolute right-8 text-slate-300 hover:text-rose-500"
          >
            <XCircle size={32} />
          </button>
        )}
        
        {/* Visual feedback for selections */}
        <AnimatePresence>
          {blinkDetected && (
            <motion.div 
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.2, opacity: 0 }}
              className="absolute inset-0 bg-primary/5 flex items-center justify-center pointer-events-none"
            >
              <LucideIcons.CheckCircle size={80} className="text-primary/20" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Keyboard Grid */}
      <div className="flex-1 flex flex-col gap-3">
        {showQuickPhrases || showFavorites ? (
          <div className={`grid ${settings.keySize === 'large' ? 'grid-cols-1' : 'grid-cols-2'} gap-3 h-full`}>
            {currentKeys.map((key, i) => {
              const isActive = activeIndex === i;
              const Icon = key.icon ? (LucideIcons as any)[key.icon] : null;
                return (
                  <div
                    key={i}
                    ref={el => keyRefs.current[i] = el}
                    className="flex-1"
                  >
                    <KeyboardKey 
                      label={key.label}
                      isActive={isActive}
                      progress={progress}
                      icon={key.icon}
                      size={key.size}
                      highContrast={settings.highContrast}
                      zoomMode={settings.zoomMode}
                    />
                  </div>
                );

            })}
          </div>
        ) : (
          keyboardRows.map((row, rowIndex) => (
            <div key={rowIndex} className="flex gap-3 h-full">
              {row.map((key) => {
                const globalIndex = allLayoutKeys.indexOf(key);
                const isActive = activeIndex === globalIndex;
                const Icon = key.icon ? (LucideIcons as any)[key.icon] : null;

                return (
                  <div
                    key={key.label + globalIndex}
                    ref={el => keyRefs.current[globalIndex] = el}
                    className={`flex-1 ${key.size === "large" ? "flex-[1.5]" : key.size === "extra" ? "flex-[2.5]" : "flex-1"}`}
                  >
                    <KeyboardKey 
                      label={key.label}
                      isActive={isActive}
                      progress={progress}
                      icon={key.icon}
                      size={key.size}
                      highContrast={settings.highContrast}
                      zoomMode={settings.zoomMode}
                    />
                  </div>
                );

              })}
            </div>
          ))
        )}
      </div>
      {/* Accessibility Overlays */}
      <AnimatePresence>
        {showHelp && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-12"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-[3rem] p-12 max-w-2xl w-full shadow-2xl relative"
            >
              <button 
                onClick={() => setShowHelp(false)}
                className="absolute top-8 right-8 text-slate-300 hover:text-slate-800"
              >
                <LucideIcons.X size={32} />
              </button>
              <div className="flex items-center gap-4 mb-8">
                <div className="w-16 h-16 bg-primary/10 rounded-3xl flex items-center justify-center text-primary">
                  <HelpCircle size={40} />
                </div>
                <div>
                  <h2 className="text-3xl font-black text-slate-800 uppercase tracking-tight">Keyboard Guide</h2>
                  <p className="text-slate-500 font-medium">Learn how to type with your eyes</p>
                </div>
              </div>
              
              <div className="space-y-6">
                <div className="flex gap-4">
                  <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center shrink-0">
                    <LucideIcons.Eye size={20} className="text-slate-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 uppercase text-sm tracking-widest mb-1">Dwell to Select</h4>
                    <p className="text-slate-500 text-sm">Focus your gaze on a key for a short time to select it. The progress bar shows when it will trigger.</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center shrink-0">
                    <LucideIcons.Zap size={20} className="text-slate-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 uppercase text-sm tracking-widest mb-1">Quick Suggestions</h4>
                    <p className="text-slate-500 text-sm">The bar above the keyboard predicts what you want to say next. Select them to speed up typing.</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center shrink-0">
                    <Volume2 size={20} className="text-slate-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 uppercase text-sm tracking-widest mb-1">Speak Mode</h4>
                    <p className="text-slate-500 text-sm">Select the SPEAK button to hear your sentence aloud.</p>
                  </div>
                </div>
              </div>

              <button 
                onClick={() => setShowHelp(false)}
                className="mt-12 w-full py-4 bg-primary text-white rounded-2xl font-black uppercase tracking-widest hover:scale-[1.02] active:scale-95 transition-all"
              >
                Got it!
              </button>
            </motion.div>
          </motion.div>
        )}

        {tutorialStep !== null && (
          <motion.div 
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="absolute bottom-12 left-1/2 -translate-x-1/2 z-40 w-full max-w-sm"
          >
            <div className="bg-amber-50 border-2 border-amber-200 p-6 rounded-3xl shadow-xl flex items-start gap-4">
              <div className="w-10 h-10 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600 shrink-0">
                <Info size={24} />
              </div>
              <div className="flex-1">
                <h4 className="font-black text-amber-800 uppercase text-[10px] tracking-widest mb-1">Practice Step {tutorialStep + 1}</h4>
                <p className="text-amber-900 text-sm font-medium leading-tight">
                  {tutorialStep === 0 ? "Let's say hello! Focus on the letter 'H'." : "Great! Now focus on the letter 'I'."}
                </p>
                <div className="mt-3 flex items-center gap-1 text-sm font-black text-amber-600">
                  <span>Look at {tutorialStep === 0 ? "H" : "I"}</span>
                  <ChevronRight size={16} />
                </div>
              </div>
              <button 
                onClick={() => setTutorialStep(null)}
                className="text-amber-400 hover:text-amber-800"
              >
                <LucideIcons.X size={20} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
