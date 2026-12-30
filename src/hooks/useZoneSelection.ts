import { useState, useEffect, useRef, useCallback } from "react";
import { Logger } from "@/utils/logger";

interface UseZoneSelectionProps {
  activeIndex: number;
  isBlinking?: boolean;
  selectionMode?: "dwell" | "blink" | "both";
  threshold?: number;
  onSelect: (index: number) => void;
}

/**
 * Hook to handle gaze-based selection via dwell or blinking.
 */
export function useZoneSelection({ 
  activeIndex, 
  isBlinking = false,
  selectionMode = "both",
  threshold = 1000, 
  onSelect 
}: UseZoneSelectionProps) {
  const [progress, setProgress] = useState(0);
  const [blinkDetected, setBlinkDetected] = useState(false);
  
  const startTimeRef = useRef<number | null>(null);
  const lastIndexRef = useRef<number>(-1);
  const isSelectedRef = useRef<boolean>(false);
  const blinkCooldownRef = useRef<boolean>(false);
  
  // Rapid blink tracking
  const blinkCountRef = useRef<number>(0);
  const lastBlinkTimeRef = useRef<number>(0);

  // Handle Blink selection logic
  useEffect(() => {
    if (activeIndex !== -1 && isBlinking && !blinkCooldownRef.current && !isSelectedRef.current) {
      const now = Date.now();
      const timeSinceLastBlink = now - lastBlinkTimeRef.current;
      
      // Update blink sequence
      if (timeSinceLastBlink < 600) {
        blinkCountRef.current += 1;
      } else {
        blinkCountRef.current = 1;
      }
      lastBlinkTimeRef.current = now;

      // Regular blink selection
      if (selectionMode === "blink" || selectionMode === "both") {
        // ... (existing logic handled below with conditional)
      }

      // Check for HELP rapid blinks (3 or more)
      const zoneId = (document.getElementById(`zone-${activeIndex}`) as any)?.dataset?.zoneId;
      const isHelpZone = zoneId === "help" || zoneId === "2" || document.getElementById(`zone-${activeIndex}`)?.innerText.toLowerCase().includes("help");

      if (isHelpZone && blinkCountRef.current >= 3) {
        blinkCooldownRef.current = true;
        isSelectedRef.current = true;
        setBlinkDetected(true);
        onSelect(activeIndex); 
        blinkCountRef.current = 0; 
        setTimeout(() => {
          blinkCooldownRef.current = false;
          isSelectedRef.current = false;
        }, 2000);
        return;
      }

      // Standard single blink selection - ignore if it's a HELP zone (needs 3 blinks)
      if (!isHelpZone && (selectionMode === "blink" || selectionMode === "both")) {
        blinkCooldownRef.current = true;
        isSelectedRef.current = true;
        setBlinkDetected(true);
        onSelect(activeIndex);
        
        if ("vibrate" in navigator) navigator.vibrate(50);

        setTimeout(() => setBlinkDetected(false), 300);
        setTimeout(() => {
          blinkCooldownRef.current = false;
          isSelectedRef.current = false;
        }, 800);
      }
    }
  }, [isBlinking, activeIndex, selectionMode, onSelect]);

  useEffect(() => {
    if (activeIndex === -1) {
      startTimeRef.current = null;
      lastIndexRef.current = -1;
      isSelectedRef.current = false;
      setProgress(0);
      return;
    }

    // Reset if moved to new zone
    if (activeIndex !== lastIndexRef.current) {
      startTimeRef.current = Date.now();
      lastIndexRef.current = activeIndex;
      isSelectedRef.current = false;
      setProgress(0);
    }

    if (selectionMode === "blink") {
      setProgress(0);
      return;
    }

    const interval = setInterval(() => {
      if (startTimeRef.current && !isSelectedRef.current) {
        const elapsed = Date.now() - startTimeRef.current;
        const currentProgress = Math.min((elapsed / threshold) * 100, 100);
        
        setProgress(currentProgress);

        if (elapsed >= threshold) {
          isSelectedRef.current = true;
          onSelect(activeIndex);
          
          if ("vibrate" in navigator) navigator.vibrate(50);
          
          setTimeout(() => setProgress(0), 200);
        }
      }
    }, 50);

    return () => clearInterval(interval);
  }, [activeIndex, threshold, onSelect, selectionMode]);

  return { progress, blinkDetected };
}
