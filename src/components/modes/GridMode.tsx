import { useMemo, useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import * as LucideIcons from "lucide-react";
import { GazePoint } from "@/types";
import { useZoneSelection } from "@/hooks/useZoneSelection";
import { TTSService } from "@/services/ttsService";
import { GridService, GridLayout, GridZone } from "@/services/gridService";
import { EmergencyService } from "@/services/emergencyService";
import { AnalyticsService } from "@/services/analyticsService";

const { Eye } = LucideIcons;

interface GridModeProps {
  gazePoint: GazePoint | null;
  isBlinking?: boolean;
  onSelect?: (zone: GridZone) => void;
}

export function GridMode({ gazePoint, isBlinking = false, onSelect }: GridModeProps) {
  const [layout, setLayout] = useState<GridLayout>(() => GridService.getActiveLayout());

  useEffect(() => {
    const interval = setInterval(() => {
      const active = GridService.getActiveLayout();
      if (active.id !== layout.id || JSON.stringify(active.zones) !== JSON.stringify(layout.zones)) {
        setLayout(active);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [layout.id, layout.zones]);

  const zones = layout.zones;

  const gridConfig = useMemo(() => {
    const count = zones.length;
    if (count <= 4) return { cols: 2, rows: 2 };
    if (count <= 6) return { cols: 3, rows: 2 };
    if (count <= 8) return { cols: 4, rows: 2 };
    if (count <= 9) return { cols: 3, rows: 3 };
    if (count <= 12) return { cols: 4, rows: 3 };
    return { cols: 4, rows: 4 };
  }, [zones.length]);

  const activeIndex = useMemo(() => {
    if (!gazePoint) return -1;
    
    const col = Math.floor(gazePoint.x * gridConfig.cols);
    const row = Math.floor(gazePoint.y * gridConfig.rows);
    
    const safeCol = Math.max(0, Math.min(gridConfig.cols - 1, col));
    const safeRow = Math.max(0, Math.min(gridConfig.rows - 1, row));
    
    const index = safeRow * gridConfig.cols + safeCol;
    return index < zones.length ? index : -1;
  }, [gazePoint, gridConfig, zones.length]);

  const activeZone = activeIndex !== -1 ? zones[activeIndex] : null;
  const isHelpActive = activeZone?.label.toLowerCase().includes("help") || activeZone?.id === "help" || activeZone?.id === "2";
  
  const dwellThreshold = isHelpActive ? 3000 : 1200;

  const speak = (text: string) => {
    TTSService.speak(text);
  };

  const handleZoneSelect = (index: number) => {
    const zone = zones[index];
    if (zone) {
      if (zone.label.toLowerCase().includes("help") || zone.id === "help" || zone.id === "2") {
        EmergencyService.trigger("USER REQUESTED HELP VIA SPEECH BOARD");
      } else {
        speak(zone.phrase);
        AnalyticsService.logPhrase(zone.phrase, "grid");
      }
      onSelect?.(zone);
    }
  };

  const selectionMode = (localStorage.getItem("eye_speak_selection_mode") as any) || "both";

  const { progress, blinkDetected } = useZoneSelection({
    activeIndex,
    isBlinking,
    selectionMode,
    threshold: dwellThreshold, 
    onSelect: handleZoneSelect
  });

  const gridStyle = {
    display: 'grid',
    gridTemplateColumns: `repeat(${gridConfig.cols}, 1fr)`,
    gridTemplateRows: `repeat(${gridConfig.rows}, 1fr)`,
  };

  return (
    <div 
      className="w-full h-full gap-4 p-4 bg-slate-50 overflow-hidden"
      style={gridStyle}
    >
      {zones.map((zone, index) => {
        const isActive = activeIndex === index;
        const IconComponent = (LucideIcons as any)[zone.icon] || LucideIcons.HelpCircle;
        
        return (
          <motion.button
            key={zone.id}
            id={`zone-${zone.id}`}
            data-zone-id={zone.id}
            onClick={() => handleZoneSelect(index)}
            className={`
              relative flex flex-col items-center justify-center gap-2 rounded-3xl
              transition-all duration-300 border-4 overflow-hidden
              ${isActive 
                ? `${zone.color} border-white shadow-[0_0_40px_rgba(0,0,0,0.15)]` 
                : 'bg-white border-transparent hover:border-slate-200 shadow-sm'}
            `}
            animate={{
              scale: isActive ? 0.98 : 1,
            }}
          >
            {/* Dwell Progress Overlay */}
            {isActive && (
              <motion.div 
                className="absolute left-0 bottom-0 h-1.5 bg-white/40"
                initial={{ width: "0%" }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.1 }}
              />
            )}

            <div className={`
              w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300
              ${isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-400'}
            `}>
              <IconComponent size={32} />
            </div>
            
            <div className="flex flex-col items-center">
              <span className={`text-xl font-black tracking-tight ${isActive ? 'text-white' : 'text-slate-800'}`}>
                {zone.label}
              </span>
              <span className={`text-[10px] font-bold uppercase tracking-wider opacity-60 ${isActive ? 'text-white' : 'text-slate-400'}`}>
                {zones.length > 9 ? '' : zone.phrase}
              </span>
            </div>

            {/* Circular Progress during dwelling */}
            {isActive && progress > 0 && (
              <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none">
                <rect
                  x="4"
                  y="4"
                  width="calc(100% - 8px)"
                  height="calc(100% - 8px)"
                  rx="16"
                  fill="none"
                  stroke="white"
                  strokeWidth="4"
                  strokeDasharray="1000"
                  strokeDashoffset={1000 - (1000 * progress) / 100}
                  className="opacity-20"
                />
              </svg>
            )}

            {/* Blink Flash Overlay */}
            <AnimatePresence>
              {isActive && blinkDetected && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-white/40 backdrop-blur-sm flex items-center justify-center"
                >
                  <Eye className="text-white" size={48} />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.button>
        );
      })}
    </div>
  );
}

