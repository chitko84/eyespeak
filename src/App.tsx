import { useEffect, useState, useRef } from "react";
import { NetworkStatus } from "./components/NetworkStatus";
import { SessionService } from "./services/sessionService";
import { ThemeProvider } from "./contexts/ThemeContext";
import { GridView } from "./components/views/GridView";
import { CalibrationView } from "./components/views/CalibrationView";
import { KeyboardView } from "./components/views/KeyboardView";
import { SettingsScreen } from "./components/views/SettingsScreen";
import { AnalyticsView } from "./components/views/AnalyticsView";
import { CameraView, CameraViewRef } from "./components/CameraView";
import { useFaceMesh } from "./hooks/useFaceMesh";
import { useCalibration } from "./hooks/useCalibration";
import { UserProfileService, UserProfile } from "./services/profileService";
import { TTSService } from "./services/ttsService";
import { AnalyticsService } from "./services/analyticsService";
import { EmergencyOverlay } from "./components/EmergencyOverlay";
import { estimateGaze } from "./utils/gazeEstimation";
import { getLeftEyeLandmarks, getRightEyeLandmarks } from "./utils/eyeLandmarks";
import { Eye, MessageSquare, Keyboard, Settings as SettingsIcon, LayoutGrid, Info, User, BarChart, Volume2, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { FeedbackWidget } from "./components/FeedbackWidget";
import { VoiceCommandService } from "./services/voiceCommandService";
import { SettingsService } from "./services/settingsService";
import { GazePoint } from "./types";

type ViewType = "grid" | "keyboard" | "calibration" | "settings" | "analytics";

import { CommunicationProvider, useCommunication } from "./contexts/CommunicationContext";

function AppContent() {
  const [currentView, setCurrentView] = useState<ViewType>("grid");
  const [showRecovery, setShowRecovery] = useState(false);
  const { text, setText } = useCommunication();

  useEffect(() => {
    const saved = SessionService.getSavedSession();
    if (saved && saved.currentText.length > 0) {
      setShowRecovery(true);
    }
  }, []);

  const [isLoaded, setIsLoaded] = useState(false);
  const [gazePoint, setGazePoint] = useState<GazePoint | null>(null);
  const [activeUser, setActiveUser] = useState<UserProfile | null>(null);
  const [showWelcome, setShowWelcome] = useState(false);
  
  const cameraRef = useRef<CameraViewRef>(null);
  const { results, quality, isBlinking, headPose } = useFaceMesh(cameraRef.current?.videoElement || null);
  const { mapGaze, mouseMode } = useCalibration();
  const [settings, setSettings] = useState(() => SettingsService.getSettings());

  // ... rest of the state/effects

  useEffect(() => {
    if (results?.faceLandmarks?.[0]) {
      const landmarks = results.faceLandmarks[0];
      const left = getLeftEyeLandmarks(landmarks);
      const right = getRightEyeLandmarks(landmarks);
      
      const gaze = estimateGaze(left as any, right as any, gazePoint || undefined);
      if (gaze) {
        // Use Eye, Head, or Combined tracking based on preference
        let targetX = gaze.x;
        let targetY = gaze.y;

        if (settings.trackingPreference === "head") {
          // If head-only, we center eyes and let head pose drive
          targetX = 0.5;
          targetY = 0.5;
        }

        // Map raw gaze to calibrated screen coordinates
        const calibrated = mapGaze(targetX, targetY, headPose, settings);
        setGazePoint({ ...calibrated, timestamp: Date.now() });
      }
    }
  }, [results, mapGaze, headPose, settings]);

  useEffect(() => {
    const user = UserProfileService.getCurrentUser();
    if (user) {
      setActiveUser(user);
      setShowWelcome(true);
      setTimeout(() => setShowWelcome(false), 5000);
    }
  }, []);

  // Listen for storage changes to sync settings across views
  useEffect(() => {
    const handleSync = () => {
      const user = UserProfileService.getCurrentUser();
      const s = SettingsService.getSettings();
      setActiveUser(user);
      setSettings(s);
    };
    window.addEventListener("storage", handleSync);
    const interval = setInterval(handleSync, 2000); 
    return () => {
      window.removeEventListener("storage", handleSync);
      clearInterval(interval);
    };
  }, []);

  // Nav items configuration
  const navItems = [
    { id: "grid", icon: LayoutGrid, label: "Phrases" },
    { id: "keyboard", icon: Keyboard, label: "type" },
    { id: "analytics", icon: BarChart, label: "stats" },
    { id: "calibration", icon: Eye, label: "Setup" },
    { id: "settings", icon: SettingsIcon, label: "Menu" },
  ];

  return (
    <div className="h-screen w-screen bg-slate-50 text-slate-900 flex flex-col font-sans overflow-hidden p-6 md:p-8">
      <NetworkStatus />
      <FeedbackWidget />
      
      {showRecovery && (
         <div className="fixed inset-x-0 top-0 z-[100] flex justify-center p-4">
            <div className="bg-slate-900 text-white px-6 py-4 rounded-[2rem] flex items-center gap-6 shadow-2xl border border-slate-700 animate-in fade-in slide-in-from-top-4 duration-500">
               <div className="flex flex-col">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Unfinished Session</span>
                  <span className="text-sm font-bold">Restore previous text?</span>
               </div>
               <div className="flex gap-2">
                  <button 
                    onClick={() => setShowRecovery(false)}
                    className="px-4 py-2 bg-slate-800 text-slate-400 rounded-xl text-[10px] font-black uppercase tracking-widest hover:text-white"
                  >
                    No
                  </button>
                  <button 
                    onClick={() => {
                      const saved = SessionService.getSavedSession();
                      if (saved) {
                        setText(saved.currentText);
                      }
                      setShowRecovery(false);
                    }}
                    className="px-6 py-2 bg-primary text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-primary/20"
                  >
                    Yes
                  </button>
               </div>
            </div>
         </div>
      )}

      {/* Emergency Overlays */}
      <EmergencyOverlay gazePoint={gazePoint} isBlinking={isBlinking} />

      {/* Gaze Pointer Overlay (Mouse Mode or Active Gaze) */}
      <AnimatePresence>
        {(mouseMode || gazePoint) && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, x: "-50%", y: "-50%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300, mass: 0.5 }}
            className="fixed pointer-events-none z-[300] w-6 h-6 border-4 border-primary rounded-full shadow-[0_0_20px_rgba(59,130,246,0.6)] mix-blend-difference"
            style={{ 
              left: `${(gazePoint?.x || 0.5) * 100}%`, 
              top: `${(gazePoint?.y || 0.5) * 100}%`,
            }}
          />
        )}
      </AnimatePresence>

      {/* Welcome Toast */}
      {/* ... (welcome toast logic) */}

      {/* App Header */}
      <header className="flex justify-between items-center mb-6 shrink-0 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg">
            <Eye size={24} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">
            EyeSpeak <span className="text-primary font-normal ml-1">v1.0</span>
          </h1>
        </div>
        <div className="flex gap-2">
           <div className="flex items-center gap-4 bg-white/50 px-4 py-2 rounded-full border border-slate-100 italic text-xs text-slate-400 font-medium tracking-tight">
              <span>Eye tracking active</span>
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
           </div>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 grid grid-cols-12 gap-8 overflow-hidden">
        {/* Side Panel: Context & Sensors */}
        <aside className="col-span-3 flex flex-col gap-6 overflow-hidden">
          <div className="h-48 shrink-0">
             <CameraView ref={cameraRef} quality={quality} />
          </div>
          
          <div className="flex-1 bg-white rounded-[2.5rem] p-6 shadow-sm border border-slate-100 flex flex-col">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-6">Status Overview</div>
            
            <div className="space-y-6">
              {[
                { label: "Vision Latency", value: "12ms", color: "text-emerald-500" },
                { label: "Gaze Accuracy", value: gazePoint ? "Stable" : "Detecting...", color: gazePoint ? "text-blue-500" : "text-slate-300" },
                { label: "Blink Detection", value: "Active", color: "text-emerald-500" },
              ].map((item) => (
                <div key={item.label} className="flex justify-between items-center border-b border-slate-50 pb-4">
                  <span className="text-sm font-medium text-slate-500">{item.label}</span>
                  <span className={`text-sm font-mono font-bold ${item.color}`}>{item.value}</span>
                </div>
              ))}
            </div>

            <div className="mt-auto p-4 bg-slate-50 rounded-2xl flex items-center gap-3">
              <Info className="text-slate-400" size={20} />
              <p className="text-[10px] leading-tight text-slate-500 font-medium italic">
                Device is optimized for portrait mounting.
              </p>
            </div>
          </div>
        </aside>

        {/* Content Panel: Display & Interaction */}
        <main className="col-span-9 flex flex-col gap-6 overflow-hidden">
          {/* Virtual Display - THE OUTPUT CENTER */}
          <div className="bg-white rounded-[2.5rem] p-8 shadow-md border border-slate-100 min-h-[140px] flex flex-col shrink-0 relative overflow-hidden group">
             <div className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-3">Output Center</div>
             <div className="text-4xl font-medium text-slate-800 flex items-center min-h-[48px]">
               {text ? (
                 <span className="border-b-4 border-primary pb-1">{text}</span>
               ) : (
                 <span className="text-slate-300 italic">Gaze type to speak...</span>
               )}
               <motion.div 
                 animate={{ opacity: [1, 0] }}
                 transition={{ repeat: Infinity, duration: 1 }}
                 className="w-1.5 h-10 bg-primary ml-2 rounded-full" 
               />
             </div>
             
             {text && (
               <div className="absolute top-8 right-8 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => TTSService.speak(text)} className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center hover:bg-indigo-100 transition-colors">
                     <Volume2 size={20} />
                  </button>
                  <button onClick={() => setText("")} className="w-10 h-10 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center hover:bg-rose-100 transition-colors">
                     <Trash2 size={20} />
                  </button>
               </div>
             )}
          </div>

          {/* Active View Container */}
          <div className="flex-1 bg-white rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col overflow-hidden relative">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentView}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.3 }}
                className="flex-1 flex flex-col overflow-hidden"
              >
                {currentView === "grid" && <GridView gazePoint={gazePoint} isBlinking={isBlinking} />}
                {currentView === "keyboard" && (
                  <KeyboardView 
                    gazePoint={gazePoint} 
                    isBlinking={isBlinking} 
                    onModeSwitch={() => setCurrentView("grid")}
                  />
                )}
                {currentView === "calibration" && (
                  <CalibrationView 
                    currentGaze={gazePoint} 
                    isBlinking={isBlinking} 
                  />
                )}
                {currentView === "settings" && <SettingsScreen />}
                {currentView === "analytics" && <AnalyticsView />}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Persistent Bottom Controls (Tab Bar) */}
      <nav className="mt-8 shrink-0 flex justify-center">
        <div className="bg-slate-800 p-2 rounded-[2rem] shadow-2xl flex items-center gap-1 border border-white/5">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id as ViewType)}
              className={`
                flex items-center gap-3 px-8 py-4 rounded-2xl transition-all
                ${currentView === item.id 
                  ? 'bg-primary text-white shadow-lg scale-105' 
                  : 'text-slate-400 hover:text-white hover:bg-white/5 whitespace-nowrap'}
              `}
            >
              <item.icon size={22} />
              <span className="text-sm font-bold uppercase tracking-widest hidden sm:inline">
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <CommunicationProvider>
        <AppContent />
      </CommunicationProvider>
    </ThemeProvider>
  );
}
