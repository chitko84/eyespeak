import { useState, useCallback, useRef, useEffect } from "react";
import { AnalyticsService } from "@/services/analyticsService";
import { SettingsService } from "@/services/settingsService";
import { useCommunication } from "@/contexts/CommunicationContext";

interface GazeTypingResult {
  text: string;
  suggestions: string[];
  quickPhrases: string[];
  typingSpeed: number; // CPM
  handleKey: (key: string, type: "char" | "action" | "suggestion" | "phrase") => void;
  clear: () => void;
  setText: (t: string) => void;
}

// ... unchanged words

export function useGazeTyping(): GazeTypingResult {
  const { text, setText, clearText, appendText, backspace } = useCommunication();
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [quickPhrases, setQuickPhrases] = useState<string[]>([]);
  const [typingSpeed, setTypingSpeed] = useState(0);
  
  const startTimeRef = useRef<number | null>(null);
  const charCountRef = useRef(0);

  // Auto-capitalize first letter and after period
  const formatText = useCallback((rawText: string) => {
    if (!rawText) return "";
    return rawText.charAt(0).toUpperCase() + rawText.slice(1);
  }, []);

  // Update quick phrases from settings and history
  useEffect(() => {
    // ... existing logic to fetch phrases
    setQuickPhrases(["Hello", "How are you", "I need help", "Thank you", "Yes", "No"]);
  }, []);

  // Word prediction
  useEffect(() => {
    const words = text.split(" ");
    const lastWord = words[words.length - 1]?.toUpperCase() || "";
    
    if (lastWord.length > 0) {
      const common = ["THE", "ARE", "YOU", "WATER", "HELLO"]
        .filter(w => w.startsWith(lastWord) && w !== lastWord)
        .slice(0, 3);
      setSuggestions(common);
    } else {
      setSuggestions([]);
    }
  }, [text]);

  // Typing speed calculation
  useEffect(() => {
    const interval = setInterval(() => {
      if (startTimeRef.current && charCountRef.current > 0) {
        const elapsedMin = (Date.now() - startTimeRef.current) / 60000;
        if (elapsedMin > 0.1) {
          setTypingSpeed(Math.round(charCountRef.current / elapsedMin));
        }
      }
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const handleKey = useCallback((value: string, type: "char" | "action" | "suggestion" | "phrase") => {
    if (!startTimeRef.current && (type === "char" || type === "phrase")) {
      startTimeRef.current = Date.now();
    }

    if (type === "char") {
      if (value === " ") {
        appendText(" ");
      } else {
        appendText(value);
      }
      charCountRef.current += 1;
    } else if (type === "suggestion" || type === "phrase") {
      appendText(value + " ");
      charCountRef.current += value.length + 1;
    } else if (value === "backspace") {
      backspace();
      if (charCountRef.current > 0) charCountRef.current -= 1;
    } else if (value === "clear") {
      clearText();
      startTimeRef.current = null;
      charCountRef.current = 0;
      setTypingSpeed(0);
    }
  }, [appendText, backspace, clearText]);

  const clear = useCallback(() => {
    clearText();
    startTimeRef.current = null;
    charCountRef.current = 0;
    setTypingSpeed(0);
  }, [clearText]);

  return {
    text,
    suggestions,
    quickPhrases,
    typingSpeed,
    handleKey,
    clear,
    setText
  };
}
