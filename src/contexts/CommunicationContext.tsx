import React, { createContext, useContext, useState, useCallback, ReactNode } from "react";

interface CommunicationContextType {
  text: string;
  setText: (text: string) => void;
  clearText: () => void;
  appendText: (val: string) => void;
  backspace: () => void;
}

const CommunicationContext = createContext<CommunicationContextType | undefined>(undefined);

export function CommunicationProvider({ children }: { children: ReactNode }) {
  const [text, setTextState] = useState("");

  const setText = useCallback((val: string) => {
    setTextState(val);
  }, []);

  const clearText = useCallback(() => {
    setTextState("");
  }, []);

  const appendText = useCallback((val: string) => {
    setTextState(prev => {
      // Basic auto-spacing logic
      if (prev && !prev.endsWith(" ") && val !== " " && !val.startsWith(",") && !val.startsWith(".") && !val.startsWith("?") && !val.startsWith("!")) {
        return prev + " " + val;
      }
      return prev + val;
    });
  }, []);

  const backspace = useCallback(() => {
    setTextState(prev => prev.slice(0, -1));
  }, []);

  return (
    <CommunicationContext.Provider value={{ text, setText, clearText, appendText, backspace }}>
      {children}
    </CommunicationContext.Provider>
  );
}

export function useCommunication() {
  const context = useContext(CommunicationContext);
  if (context === undefined) {
    throw new Error("useCommunication must be used within a CommunicationProvider");
  }
  return context;
}
