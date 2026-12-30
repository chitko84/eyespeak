import React from "react";
import { KeyboardMode } from "@/components/modes/KeyboardMode";
import { GazePoint } from "@/types";

interface KeyboardViewProps {
  gazePoint: GazePoint | null;
  isBlinking?: boolean;
  onModeSwitch?: () => void;
}

export function KeyboardView({ gazePoint, isBlinking, onModeSwitch }: KeyboardViewProps) {
  return (
    <KeyboardMode 
      gazePoint={gazePoint} 
      isBlinking={isBlinking} 
      onModeSwitch={onModeSwitch} 
    />
  );
}
