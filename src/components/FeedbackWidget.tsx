import React, { useState } from "react";
import { MessageSquare, Star, Send, X, Sparkles, History } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Card } from "./ui/card";

export function FeedbackWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<"menu" | "rating" | "feature" | "changelog">("menu");
  const [rating, setRating] = useState(0);

  const changelog = [
    { version: "1.2.0", changes: ["PWA Support", "Offline Mode", "Head Pose Tracking"] },
    { version: "1.1.0", changes: ["I18n: Spanish & Chinese", "Caregiver Dashboard"] },
    { version: "1.0.0", changes: ["Initial Release", "Gaze Keyboard", "Board Editor"] }
  ];

  return (
    <>
      {/* Floating Toggle */}
      <button 
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-indigo-600 text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all z-40"
      >
        <MessageSquare size={28} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed bottom-24 right-6 w-80 z-50"
          >
            <Card className="rounded-[2.5rem] bg-white shadow-[0_20px_50px_rgba(0,0,0,0.2)] border-none overflow-hidden">
               <div className="p-6 bg-indigo-600 text-white flex justify-between items-center">
                  <h4 className="font-black uppercase tracking-widest text-xs">EyeSpeak Feedback</h4>
                  <button onClick={() => { setIsOpen(false); setStep("menu"); }} className="hover:rotate-90 transition-transform">
                     <X size={20} />
                  </button>
               </div>

               <div className="p-6 space-y-4">
                  {step === "menu" && (
                    <div className="space-y-2">
                       <button onClick={() => setStep("rating")} className="w-full p-4 bg-slate-50 rounded-2xl flex items-center gap-4 hover:bg-indigo-50 hover:text-indigo-600 transition-all font-bold text-sm">
                          <Star size={20} className="text-amber-500" /> Rate EyeSpeak
                       </button>
                       <button onClick={() => setStep("feature")} className="w-full p-4 bg-slate-50 rounded-2xl flex items-center gap-4 hover:bg-indigo-50 hover:text-indigo-600 transition-all font-bold text-sm">
                          <Sparkles size={20} className="text-indigo-500" /> Request Feature
                       </button>
                       <button onClick={() => setStep("changelog")} className="w-full p-4 bg-slate-50 rounded-2xl flex items-center gap-4 hover:bg-indigo-50 hover:text-indigo-600 transition-all font-bold text-sm">
                          <History size={20} className="text-slate-500" /> Recent Updates
                       </button>
                    </div>
                  )}

                  {step === "rating" && (
                    <div className="text-center space-y-6 py-4">
                       <p className="text-sm font-bold text-slate-600">How helpful is EyeSpeak?</p>
                       <div className="flex justify-center gap-2">
                          {[1, 2, 3, 4, 5].map((s) => (
                             <button key={s} onClick={() => setRating(s)} className={`transition-all ${rating >= s ? "text-amber-500 scale-110" : "text-slate-200"}`}>
                                <Star size={32} fill={rating >= s ? "currentColor" : "none"} />
                             </button>
                          ))}
                       </div>
                       {rating > 0 && (
                         <button onClick={() => { alert("Thanks for your feedback!"); setIsOpen(false); }} className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs">Submit</button>
                       )}
                    </div>
                  )}

                  {step === "feature" && (
                    <div className="space-y-4">
                       <textarea 
                         placeholder="What should we build next? (e.g., Apple HomeKit, Spotify...)"
                         className="w-full h-32 bg-slate-50 border-none rounded-2xl p-4 text-sm font-medium outline-none focus:ring-2 ring-indigo-500/20"
                       />
                       <button onClick={() => { alert("Feature request sent!"); setIsOpen(false); }} className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2">
                          <Send size={14} /> Send Request
                       </button>
                    </div>
                  )}

                  {step === "changelog" && (
                    <div className="space-y-6 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                       {changelog.map((entry) => (
                         <div key={entry.version} className="space-y-2">
                            <h5 className="text-xs font-black text-indigo-600 uppercase tracking-widest">{entry.version}</h5>
                            <ul className="space-y-1">
                               {entry.changes.map((c, i) => (
                                 <li key={i} className="text-[11px] font-bold text-slate-500 flex items-center gap-2">
                                    <div className="w-1 h-1 bg-slate-300 rounded-full" /> {c}
                                 </li>
                               ))}
                            </ul>
                         </div>
                       ))}
                       <button onClick={() => setStep("menu")} className="w-full text-center text-[10px] font-black uppercase text-slate-400 py-2">Back</button>
                    </div>
                  )}
               </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
