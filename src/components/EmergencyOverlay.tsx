import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ShieldAlert, Check } from "lucide-react";
import { EmergencyService } from "@/services/emergencyService";
import { GazePoint } from "@/types";
import { useZoneSelection } from "@/hooks/useZoneSelection";

interface EmergencyOverlayProps {
  gazePoint: GazePoint | null;
  isBlinking: boolean;
}

export function EmergencyOverlay({ gazePoint, isBlinking }: EmergencyOverlayProps) {
  const [isAlerting, setIsAlerting] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    EmergencyService.onTrigger((msg) => {
      setMessage(msg);
      setIsAlerting(true);
      setNeedsConfirmation(true);
    });
  }, []);

  const handleResolve = () => {
    EmergencyService.resolve();
    setIsAlerting(false);
    setNeedsConfirmation(false);
  };

  // Selection logic for the "I'm Okay" button (Zone index 0)
  const activeIndex = useMemo(() => {
    if (!gazePoint || !isAlerting) return -1;
    // Assuming the button is in the center-bottom area
    // Let's just track if they are looking at the lower half of the screen
    return gazePoint.y > 0.6 ? 0 : -1;
  }, [gazePoint, isAlerting]);

  const { progress } = useZoneSelection({
    activeIndex,
    isBlinking,
    threshold: 2000,
    onSelect: handleResolve
  });

  if (!isAlerting) return null;

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[9999] flex items-center justify-center"
      >
        {/* Flashing Background Layer */}
        <motion.div 
          animate={{ backgroundColor: ["rgba(255,0,0,0.4)", "rgba(255,0,0,0.9)", "rgba(255,0,0,0.4)"] }}
          transition={{ duration: 0.3, repeat: Infinity }}
          className="absolute inset-0"
        />

        {/* Content Box */}
        <motion.div 
          initial={{ scale: 0.8, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          className="relative bg-white rounded-[4rem] p-12 border-8 border-rose-600 shadow-[0_0_100px_rgba(225,29,72,0.5)] max-w-2xl w-full mx-4 text-center"
        >
          <div className="flex flex-col items-center gap-8">
            <motion.div 
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 0.6, repeat: Infinity }}
              className="w-32 h-32 bg-rose-600 rounded-full flex items-center justify-center text-white shadow-lg"
            >
              <ShieldAlert size={64} />
            </motion.div>

            <div className="space-y-4">
              <h2 className="text-6xl font-black text-rose-600 uppercase tracking-tighter">EMERGENCY</h2>
              <p className="text-2xl font-bold text-slate-800 tracking-tight">Help request has been triggered.</p>
              <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Alerting emergency contacts via SMS...</p>
            </div>

            {needsConfirmation && (
              <div className="w-full pt-8 h-48 relative">
                <button 
                  onClick={handleResolve}
                  className={`
                    w-full h-full bg-emerald-500 hover:bg-emerald-600 text-white rounded-[2.5rem] 
                    flex flex-col items-center justify-center gap-2 shadow-xl transition-all 
                    ${activeIndex === 0 ? 'scale-105 ring-8 ring-emerald-200' : ''}
                  `}
                >
                  <Check size={48} />
                  <span className="text-2xl font-black uppercase tracking-widest leading-none">I'm Okay</span>
                  <p className="text-[10px] font-bold opacity-60 mt-2">LOOK AT THIS BUTTON TO CONFIRM</p>
                  
                  {/* Progress bar inside button */}
                  {activeIndex === 0 && (
                    <motion.div 
                      className="absolute bottom-0 left-0 h-2 bg-white/40"
                      initial={{ width: "0%" }}
                      animate={{ width: `${progress}%` }}
                    />
                  )}
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
