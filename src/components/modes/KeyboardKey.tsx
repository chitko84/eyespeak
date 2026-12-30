import React, { memo } from 'react';
import { motion } from 'motion/react';
import * as LucideIcons from 'lucide-react';

interface KeyProps {
  label: string;
  isActive: boolean;
  progress: number;
  icon?: string;
  size?: string;
  highContrast?: boolean;
  zoomMode?: boolean;
}

export const KeyboardKey = memo(({ label, isActive, progress, icon, size, highContrast, zoomMode }: KeyProps) => {
  const Icon = icon ? (LucideIcons as any)[icon] : null;
  
  return (
    <motion.div
      className={`
        relative flex flex-col items-center justify-center rounded-2xl
        transition-all duration-200 border-2 h-full w-full
        ${size === "large" ? "flex-[1.5]" : size === "extra" ? "flex-[2.5]" : "flex-1"}
        ${isActive 
          ? (highContrast ? "bg-yellow-400 border-yellow-400 z-10" : "bg-primary border-primary shadow-lg shadow-primary/20") 
          : (highContrast ? "bg-black border-slate-800" : "bg-white border-slate-100 hover:border-slate-200 shadow-sm")}
        ${isActive && zoomMode ? "scale-105" : "scale-[0.98]"}
      `}
    >
      {isActive && progress > 0 && (
        <motion.div 
          className={`absolute bottom-0 left-0 h-1 ${highContrast ? "bg-black/40" : "bg-white/40"}`}
          initial={{ width: "0%" }}
          animate={{ width: `${progress}%` }}
        />
      )}

      {Icon && <Icon size={isActive ? 28 : 20} className={isActive ? (highContrast ? "text-black" : "text-white") : (highContrast ? "text-slate-600" : "text-slate-400 mb-1")} />}
      <span className={`
        ${size === "extra" ? "text-xl" : "text-2xl"} 
        font-black tracking-tight
        ${isActive ? (highContrast ? "text-black" : "text-white") : (highContrast ? "text-slate-400" : "text-slate-700")}
      `}>
        {label}
      </span>
    </motion.div>
  );
});

KeyboardKey.displayName = "KeyboardKey";
