/**
 * @file CameraView.tsx
 * @description Core component for initializing and managing the camera stream.
 * It handles permission requests, loading states, and provides the video 
 * element ref to parent components for vision processing.
 * 
 * Use cases:
 * - Serving as the vision input for gaze tracking.
 * - Displaying a visual feedback loop for user positioning.
 */

import React, { useRef, useEffect, useState, forwardRef, useImperativeHandle } from "react";
import { Camera, AlertCircle, Loader2, Sparkles, Sun, Moon, Maximize2, Minimize2, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { GazeData } from "@/lib/vision";

interface CameraViewProps {
  onStreamInit?: (stream: MediaStream) => void;
  onError?: (error: string) => void;
  className?: string;
  quality?: GazeData["quality"] | null;
}

export interface CameraViewRef {
  videoElement: HTMLVideoElement | null;
  stream: MediaStream | null;
}

export const CameraView = forwardRef<CameraViewRef, CameraViewProps>(({ 
  onStreamInit, 
  onError, 
  className = "",
  quality
}, ref) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Expose the video element and stream to parents
  useImperativeHandle(ref, () => ({
    videoElement: videoRef.current,
    stream: stream
  }));

  useEffect(() => {
    let currentStream: MediaStream | null = null;

    async function initCamera() {
      setLoading(true);
      setError(null);

      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 640 },
            height: { ideal: 480 },
            frameRate: { ideal: 30 }
          }
        });

        currentStream = mediaStream;
        setStream(mediaStream);

        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          // Wait for metadata to load before signaling completion
          videoRef.current.onloadedmetadata = () => {
            setLoading(false);
            if (onStreamInit) onStreamInit(mediaStream);
          };
        }
      } catch (err: any) {
        setLoading(false);
        let errorMessage = "Could not access camera.";
        
        if (err.name === "NotAllowedError") {
          errorMessage = "Camera permission denied. Please enable it in your browser settings.";
        } else if (err.name === "NotFoundError") {
          errorMessage = "No camera found on this device.";
        }
        
        setError(errorMessage);
        if (onError) onError(errorMessage);
      }
    }

    initCamera();

    return () => {
      if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [onStreamInit, onError]);

  const getStatusMessage = () => {
    if (!quality) return "Initializing sensors...";
    if (!quality.faceDetected) return "No face detected";
    if (quality.lighting === "too-dark") return "Environment too dark";
    if (quality.lighting === "backlit") return "Backlighting detected";
    if (quality.distance === "too-close") return "Move further away";
    if (quality.distance === "too-far") return "Move closer";
    return "Optimized alignment";
  };

  return (
    <div className={`relative w-full h-full bg-slate-900 overflow-hidden rounded-3xl ${className}`}>
      <AnimatePresence mode="wait">
        {loading && (
          <motion.div 
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-900 text-white"
          >
            <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
            <span className="text-sm font-bold uppercase tracking-widest opacity-70">Initializing Sensors...</span>
          </motion.div>
        )}

        {error && (
          <motion.div 
            key="error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-900 p-8 text-center"
          >
            <div className="w-16 h-16 bg-red-500/20 rounded-2xl flex items-center justify-center text-red-500 mb-6">
              <AlertCircle size={32} />
            </div>
            <h3 className="text-xl font-bold text-white mb-2 tracking-tight">Camera Error</h3>
            <p className="text-slate-400 text-sm max-w-xs mx-auto leading-relaxed">
              {error}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className={`w-full h-full object-cover scale-x-[-1] transition-opacity duration-700 ${loading ? 'opacity-0' : 'opacity-40'}`}
      />
      
      {/* Visual Hint: Face Oval Overlay */}
      {!loading && !error && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div 
            className={`w-[60%] h-[75%] border-2 border-dashed rounded-[50%] transition-colors duration-500 ${
              quality?.faceDetected ? 'border-primary/40' : 'border-white/20'
            }`} 
          />
          
          {/* Decorative HUD Scanline */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_transparent_0%,_black_90%)] opacity-30" />
          <div className="absolute top-0 left-0 w-full h-px bg-primary/20 animate-scanline" />

          {/* Status Indicators overlay */}
          <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between">
             <div className="bg-black/60 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 flex items-center gap-3">
                {quality?.faceDetected ? (
                   <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                ) : (
                   <div className="w-2 h-2 rounded-full bg-red-500" />
                )}
                <span className="text-[10px] font-bold text-white uppercase tracking-widest">
                  {getStatusMessage()}
                </span>
             </div>

             <div className="flex gap-2">
                {quality?.lighting === "too-dark" && (
                   <div className="bg-amber-500 text-white p-2 rounded-full shadow-lg">
                      <Moon size={14} />
                   </div>
                )}
                {quality?.lighting === "backlit" && (
                   <div className="bg-amber-500 text-white p-2 rounded-full shadow-lg">
                      <Sun size={14} />
                   </div>
                )}
                {quality?.distance === "too-close" && (
                   <div className="bg-red-500 text-white p-2 rounded-full shadow-lg">
                      <Maximize2 size={14} />
                   </div>
                )}
                {quality?.distance === "too-far" && (
                   <div className="bg-blue-500 text-white p-2 rounded-full shadow-lg">
                      <Minimize2 size={14} />
                   </div>
                )}
                {quality?.faceDetected && quality?.lighting === "good" && quality?.distance === "just-right" && (
                   <div className="bg-emerald-500 text-white p-2 rounded-full shadow-lg">
                      <CheckCircle2 size={14} />
                   </div>
                )}
             </div>
          </div>
        </div>
      )}
    </div>
  );
});

CameraView.displayName = "CameraView";
