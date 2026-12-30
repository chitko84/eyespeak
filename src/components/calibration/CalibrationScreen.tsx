import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, CheckCircle, Info, RefreshCw } from "lucide-react";
import { Logger } from "@/utils/logger";
import { CalibrationPoint, GazePoint } from "@/types";

interface CalibrationScreenProps {
  onComplete: (data: CalibrationPoint[]) => void;
  onSkip: () => void;
  currentGaze?: GazePoint | null;
  isBlinking?: boolean;
}

const POINTS = [
  { id: 1, x: 0.1, y: 0.1, label: "Top Left" },
  { id: 2, x: 0.9, y: 0.1, label: "Top Right" },
  { id: 3, x: 0.5, y: 0.5, label: "Center" },
  { id: 4, x: 0.1, y: 0.9, label: "Bottom Left" },
  { id: 5, x: 0.9, y: 0.9, label: "Bottom Right" },
];

const SAMPLES_NEEDED = 20;

export function CalibrationScreen({ onComplete, onSkip, currentGaze, isBlinking }: CalibrationScreenProps) {
  const [phase, setPhase] = useState<"calibration" | "validation" | "result">("calibration");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [recordedData, setRecordedData] = useState<CalibrationPoint[]>([]);
  const [validationPoints, setValidationPoints] = useState<typeof POINTS>([]);
  const [validationErrors, setValidationErrors] = useState<number[]>([]);
  const [samplesBuffer, setSamplesBuffer] = useState<GazePoint[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  const blinkDebounce = useRef<boolean>(false);
  const currentPoint = phase === "calibration" ? POINTS[currentIndex] : validationPoints[currentIndex];

  // Collect samples into a buffer while calibrating
  useEffect(() => {
    if (currentGaze) {
      setSamplesBuffer(prev => {
        const next = [...prev, currentGaze];
        // Keep only the most recent 20 samples
        if (next.length > SAMPLES_NEEDED) return next.slice(1);
        return next;
      });
    }
  }, [currentGaze]);

  // Handle blink to confirm
  useEffect(() => {
    if (isBlinking && !blinkDebounce.current && samplesBuffer.length >= SAMPLES_NEEDED) {
      blinkDebounce.current = true;
      handleConfirm();
      setTimeout(() => {
        blinkDebounce.current = false;
      }, 1000); 
    }
  }, [isBlinking, samplesBuffer]);

  // Initialize validation points when entering validation phase
  useEffect(() => {
    if (phase === "validation" && validationPoints.length === 0) {
      const vPoints = Array.from({ length: 3 }).map((_, i) => ({
        id: 10 + i,
        x: 0.2 + Math.random() * 0.6,
        y: 0.2 + Math.random() * 0.6,
        label: `Test Point ${i + 1}`
      }));
      setValidationPoints(vPoints);
    }
  }, [phase]);

  const handleConfirm = () => {
    setError(null);
    
    // Process samples
    const sortedX = [...samplesBuffer].map(p => p.x).sort((a, b) => a - b);
    const sortedY = [...samplesBuffer].map(p => p.y).sort((a, b) => a - b);
    const medianX = sortedX[Math.floor(sortedX.length / 2)];
    const medianY = sortedY[Math.floor(sortedY.length / 2)];

    const filtered = samplesBuffer.filter(p => 
      Math.abs(p.x - medianX) < 0.15 && Math.abs(p.y - medianY) < 0.15
    );

    if (filtered.length < 5) {
      setError("Recording was unstable. Please keep your eyes steady and try again.");
      return;
    }

    const avgX = filtered.reduce((sum, p) => sum + p.x, 0) / filtered.length;
    const avgY = filtered.reduce((sum, p) => sum + p.y, 0) / filtered.length;

    if (phase === "calibration") {
      const newPointEntry: CalibrationPoint = {
        index: currentIndex,
        expectedX: currentPoint.x,
        expectedY: currentPoint.y,
        recordedGazePoints: [{ x: avgX, y: avgY, timestamp: Date.now() }],
      };

      const updatedData = [...recordedData, newPointEntry];
      setRecordedData(updatedData);
      setSamplesBuffer([]); 

      if (currentIndex < POINTS.length - 1) {
        setCurrentIndex(currentIndex + 1);
      } else {
        // Move to validation
        setPhase("validation");
        setCurrentIndex(0);
        Logger.logInfo("Calibration", "Calibration points complete. Starting validation.");
      }
    } else if (phase === "validation") {
      // Calculate error in 0-1 range, convert to pixels (approx 1920x1080)
      const dist = Math.sqrt(Math.pow(avgX - currentPoint.x, 2) + Math.pow(avgY - currentPoint.y, 2));
      const pixelError = dist * 1000; // Heuristic: 0.1 error ~ 100 units
      
      setValidationErrors(prev => [...prev, pixelError]);
      setSamplesBuffer([]);

      if (currentIndex < validationPoints.length - 1) {
        setCurrentIndex(currentIndex + 1);
      } else {
        setPhase("result");
      }
    }
  };

  const getAccuracyFeedback = () => {
    const avgError = validationErrors.reduce((a, b) => a + b, 0) / validationErrors.length;
    if (avgError < 50) return { label: "Excellent", color: "text-emerald-400", bg: "bg-emerald-400/10" };
    if (avgError < 120) return { label: "Good", color: "text-blue-400", bg: "bg-blue-400/10" };
    return { label: "Poor", color: "text-amber-400", bg: "bg-amber-400/10" };
  };

  if (phase === "result") {
    const avgError = validationErrors.reduce((a, b) => a + b, 0) / validationErrors.length;
    const quality = getAccuracyFeedback();

    return (
      <div className="fixed inset-0 z-[100] bg-slate-900/95 backdrop-blur-xl flex flex-col items-center justify-center">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-white/5 border border-white/10 p-12 rounded-[3rem] max-w-md w-full text-center"
        >
          <div className={`w-20 h-20 mx-auto rounded-3xl flex items-center justify-center text-white mb-6 ${avgError < 120 ? "bg-emerald-500" : "bg-amber-500"}`}>
            <CheckCircle size={40} />
          </div>
          <h2 className="text-3xl font-black text-white mb-2 tracking-tight">Calibration Verified</h2>
          <p className="text-white/50 mb-8 max-w-[280px] mx-auto text-sm leading-relaxed">
            We've tested your accuracy across the screen.
          </p>

          <div className="grid grid-cols-2 gap-4 mb-8">
            <div className={`p-4 rounded-2xl border border-white/5 ${quality.bg}`}>
              <div className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1">Quality</div>
              <div className={`text-xl font-black ${quality.color}`}>{quality.label}</div>
            </div>
            <div className="p-4 rounded-2xl border border-white/5 bg-white/5">
              <div className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1">Avg Error</div>
              <div className="text-xl font-black text-white">{Math.round(avgError)} px</div>
            </div>
          </div>

          <div className="space-y-3">
            <button 
              onClick={() => {
                localStorage.setItem("eye_speak_calibration", JSON.stringify(recordedData));
                localStorage.setItem("eye_speak_quality", JSON.stringify({ avgError, timestamp: Date.now() }));
                onComplete(recordedData);
              }}
              className="w-full py-4 bg-primary text-white rounded-2xl font-bold uppercase tracking-widest shadow-xl shadow-primary/20 hover:bg-blue-600 transition-all"
            >
              Finish Setup
            </button>
            {avgError > 100 && (
              <button 
                onClick={() => {
                  setPhase("calibration");
                  setCurrentIndex(0);
                  setRecordedData([]);
                  setValidationErrors([]);
                  setValidationPoints([]);
                }}
                className="w-full py-4 bg-white/5 text-white/70 rounded-2xl font-bold uppercase tracking-widest hover:bg-white/10 transition-all flex items-center justify-center gap-2"
              >
                <RefreshCw size={14} />
                Recalibrate
              </button>
            )}
          </div>
        </motion.div>
      </div>
    );
  }

  const progress = (samplesBuffer.length / SAMPLES_NEEDED) * 100;

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/95 backdrop-blur-xl flex flex-col items-center justify-center overflow-hidden">
      {/* Background Grid Accent */}
      <div className="absolute inset-0 opacity-10 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_#3b82f6_1px,_transparent_1px)] [background-size:40px_40px]" />
      </div>

      {/* Progress Header */}
      <div className="absolute top-12 left-1/2 -translate-x-1/2 flex flex-col items-center gap-4 w-full max-w-md px-6">
        <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
          <motion.div 
            className="h-full bg-primary shadow-[0_0_15px_rgba(59,130,246,0.5)]"
            initial={{ width: 0 }}
            animate={{ width: `${((currentIndex) / POINTS.length) * 100}%` }}
          />
        </div>
        <div className="flex justify-between w-full text-[10px] font-bold text-white/40 uppercase tracking-[0.3em]">
          <span>Point {currentIndex + 1} of {POINTS.length}</span>
          <span>{Math.round(((currentIndex) / POINTS.length) * 100)}% Complete</span>
        </div>
      </div>

      {/* Main Instructions */}
      <AnimatePresence mode="wait">
        <motion.div 
          key={currentIndex}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="absolute top-32 flex flex-col items-center text-center px-8"
        >
          <h2 className="text-3xl font-black text-white mb-4 tracking-tight">
            Follow the <span className="text-primary italic">Blue Dot</span>
          </h2>
          <div className="flex flex-col items-center gap-3 bg-white/5 border border-white/10 px-6 py-3 rounded-2xl">
            <div className="flex items-center gap-3">
              <Info className="text-primary" size={18} />
              <p className="text-white/70 text-sm font-medium">
                Look at the dot until it glows, then <span className="text-white font-bold underline decoration-primary underline-offset-4 tracking-tight">blink firmly</span>.
              </p>
            </div>
            {error && (
              <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }}
                className="flex items-center gap-2 text-red-400 text-xs font-bold"
              >
                <RefreshCw size={12} className="animate-spin" />
                {error}
              </motion.div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Animated Calibration Point */}
      <motion.div
        key={`point-${currentIndex}`}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ 
          scale: 1, 
          opacity: 1,
          left: `${currentPoint.x * 100}%`,
          top: `${currentPoint.y * 100}%`,
          x: "-50%",
          y: "-50%"
        }}
        transition={{ type: "spring", damping: 20, stiffness: 100 }}
        className="absolute z-50 flex items-center justify-center pointer-events-none"
      >
        <div className="relative">
          {/* Progress Circular Ring */}
          <svg className="absolute inset-0 w-32 h-32 -m-16 -rotate-90">
            <circle
              cx="64"
              cy="64"
              r="30"
              fill="none"
              stroke="white"
              strokeOpacity="0.1"
              strokeWidth="4"
            />
            <motion.circle
              cx="64"
              cy="64"
              r="30"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeDasharray={188.4}
              animate={{ strokeDashoffset: 188.4 - (188.4 * progress) / 100 }}
              className="text-primary"
            />
          </svg>

          {/* Pulsing Outer Rings (only when ready) */}
          {progress >= 100 && (
            <>
              <motion.div 
                animate={{ scale: [1, 1.5, 1], opacity: [0.3, 0.1, 0.3] }}
                transition={{ duration: 1, repeat: Infinity }}
                className="absolute inset-0 w-24 h-24 -m-12 border-4 border-primary rounded-full"
              />
            </>
          )}
          
          {/* Main Dot */}
          <div className={`w-8 h-8 rounded-full shadow-2xl transition-all duration-500 border-4 border-white flex items-center justify-center ${
            progress >= 100 ? 'bg-primary scale-125 shadow-primary/80' : 'bg-white/20'
          }`}>
            {progress >= 100 && <div className="w-1 h-1 bg-white rounded-full animate-ping" />}
          </div>
        </div>
      </motion.div>

      {/* Footer Controls */}
      <div className="absolute bottom-12 flex gap-4">
        <button 
          onClick={onSkip}
          className="group flex items-center gap-3 px-8 py-4 bg-white/5 border border-white/10 text-white/50 hover:text-white hover:bg-white/10 rounded-2xl transition-all font-bold uppercase tracking-widest text-xs"
        >
          <X size={18} className="group-hover:rotate-90 transition-transform" />
          Skip
        </button>
        
        {progress >= 100 && (
          <button 
            onClick={handleConfirm}
            className="flex items-center gap-3 px-8 py-4 bg-primary text-white rounded-2xl shadow-xl shadow-primary/20 hover:bg-blue-600 transition-all font-bold uppercase tracking-widest text-xs animate-bounce"
          >
            <CheckCircle size={18} />
            Capture
          </button>
        )}
      </div>

      {/* Visual Feedback for Gaze (debug) */}
      {currentGaze && (
        <div 
          className="absolute w-3 h-3 bg-emerald-500/40 border border-emerald-400 rounded-full pointer-events-none transition-all duration-75"
          style={{ 
            left: `${currentGaze.x * 100}%`, 
            top: `${currentGaze.y * 100}%`,
            transform: "translate(-50%, -50%)"
          }}
        />
      )}
    </div>
  );
}
