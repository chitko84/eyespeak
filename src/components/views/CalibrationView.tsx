import React, { useState } from "react";
import { Card } from "@/components/ui/card";
import { Camera, CheckCircle2 } from "lucide-react";
import { CalibrationScreen } from "../calibration/CalibrationScreen";
import { GazePoint } from "@/types";

interface CalibrationViewProps {
  currentGaze?: GazePoint | null;
  isBlinking?: boolean;
}

export function CalibrationView({ currentGaze, isBlinking }: CalibrationViewProps) {
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [complete, setComplete] = useState(false);

  if (isCalibrating) {
    return (
      <CalibrationScreen 
        currentGaze={currentGaze}
        isBlinking={isBlinking}
        onComplete={() => {
          setIsCalibrating(false);
          setComplete(true);
        }}
        onSkip={() => setIsCalibrating(false)}
      />
    );
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-8">
      <Card className="w-full max-w-md p-12 text-center border-dashed border-4 border-primary/20 bg-primary/5 flex flex-col items-center gap-6 rounded-[3rem]">
        <div className={`w-20 h-20 rounded-3xl flex items-center justify-center text-white transition-colors duration-500 ${complete ? 'bg-emerald-500' : 'bg-primary'}`}>
          {complete ? <CheckCircle2 size={40} /> : <Camera size={40} />}
        </div>
        
        <div>
          <h2 className="text-3xl font-black tracking-tight mb-2">
            {complete ? "Vision Ready" : "Setup Vision"}
          </h2>
          <p className="text-slate-500 text-sm leading-relaxed">
            {complete 
              ? "Calibration data saved. Your eye movements are now mapped to the screen." 
              : "We need to map your eye movements to the screen for accurate tracking. Please follow the blue dot."}
          </p>
        </div>

        <button 
          onClick={() => setIsCalibrating(true)}
          className={`w-full py-4 rounded-2xl font-bold uppercase tracking-widest transition-all ${complete ? 'bg-slate-100 text-slate-800' : 'bg-primary text-white shadow-xl shadow-primary/20 hover:bg-blue-600'}`}
        >
          {complete ? "Recalibrate" : "Start Calibration"}
        </button>
      </Card>
    </div>
  );
}
