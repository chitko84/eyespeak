import { useEffect, useRef, useState, useCallback } from "react";
import { FaceLandmarkerResult } from "@mediapipe/tasks-vision";
import { VisionEngine, GazeData } from "@/lib/vision";
import { Logger } from "@/utils/logger";
import { AppConfig } from "@/config/AppConfig";
import { TTSService } from "@/services/ttsService";

/**
 * Hook to manage MediaPipe Face Mesh processing.
 * Wraps VisionEngine and provides frame-by-frame results.
 */
export function useFaceMesh(videoElement: HTMLVideoElement | null) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<FaceLandmarkerResult | null>(null);
  const [quality, setQuality] = useState<GazeData["quality"] | null>(null);
  const [isBlinking, setIsBlinking] = useState(false);
  const [headPose, setHeadPose] = useState<GazeData["headPose"]>({ pitch: 0, yaw: 0, roll: 0 });
  
  const engineRef = useRef<VisionEngine | null>(null);
  const requestRef = useRef<number | null>(null);
  const lastProcessTime = useRef<number>(0);
  const frameCount = useRef<number>(0);
  const lastFpsTime = useRef<number>(performance.now());
  const lastPromptTime = useRef<number>(0);

  const init = useCallback(async () => {
    Logger.logInfo("useFaceMesh", "Initializing hook...");
    setIsLoading(true);
    setError(null);

    try {
      if (!engineRef.current) {
        engineRef.current = new VisionEngine();
        await engineRef.current.init();
      }
      setIsLoading(false);
      Logger.logInfo("useFaceMesh", "Hook initialization complete.");
    } catch (err: any) {
      const msg = "Failed to initialize FaceMesh. Retrying in 3s...";
      setError(msg);
      Logger.logError("useFaceMesh", err);
      // Retry logic
      setTimeout(init, 3000);
    }
  }, []);

  const handleAccessibilityPrompts = (q: GazeData["quality"]) => {
    const now = Date.now();
    if (now - lastPromptTime.current < 10000) return; // 10s cooldown for guidance

    if (!q.faceDetected) {
      TTSService.speak("No face detected. Please face the camera.");
      lastPromptTime.current = now;
      return;
    }
    
    if (q.lighting === "too-dark") {
      TTSService.speak("It's too dark. Please turn on more lights.");
      lastPromptTime.current = now;
    } else if (q.lighting === "backlit") {
      TTSService.speak("Too much light from behind. Try adjusting your position.");
      lastPromptTime.current = now;
    } else if (q.distance === "too-close") {
      TTSService.speak("You are too close. Please move back.");
      lastPromptTime.current = now;
    } else if (q.distance === "too-far") {
      TTSService.speak("You are too far. Please move closer.");
      lastPromptTime.current = now;
    }
  };

  const processFrame = useCallback(() => {
    if (!videoElement || !engineRef.current || videoElement.readyState !== 4) {
      requestRef.current = requestAnimationFrame(processFrame);
      return;
    }

    const now = performance.now();
    const targetInterval = 1000 / AppConfig.vision.processingFrameRate;

    if (now - lastProcessTime.current >= targetInterval) {
      try {
        const detectStart = performance.now();
        
        // Use processVideoFrame to get both quality and raw results in ONE call
        const gazeData = engineRef.current.processVideoFrame(videoElement);
        const res = engineRef.current.getLastResults(); 
        
        const detectEnd = performance.now();

        if (gazeData) {
          setQuality(gazeData.quality);
          setIsBlinking(gazeData.isBlinking);
          setHeadPose(gazeData.headPose);
          handleAccessibilityPrompts(gazeData.quality);
        }

        if (res) {
          setResults(res);
        }

        lastProcessTime.current = now;
        frameCount.current++;

        // Performance monitoring
        if (AppConfig.vision.performanceMonitoring) {
          const latency = detectEnd - detectStart;
          if (now - lastFpsTime.current >= 1000) {
            const fps = Math.round((frameCount.current * 1000) / (now - lastFpsTime.current));
            Logger.logInfo("useFaceMesh", `Performance: ${fps} FPS | Detection Latency: ${latency.toFixed(2)}ms`);
            frameCount.current = 0;
            lastFpsTime.current = now;
          }
        }
      } catch (err) {
        Logger.logError("useFaceMesh", "Frame processing error");
      }
    }

    requestRef.current = requestAnimationFrame(processFrame);
  }, [videoElement]);

  useEffect(() => {
    init();
    return () => {
      Logger.logInfo("useFaceMesh", "Cleaning up...");
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [init]);

  useEffect(() => {
    if (!isLoading && !error && videoElement) {
      requestRef.current = requestAnimationFrame(processFrame);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isLoading, error, videoElement, processFrame]);

  // Derived eye landmarks for convenience as requested
  const eyeLandmarks = results?.faceLandmarks?.[0] ? {
    left: [results.faceLandmarks[0][33], results.faceLandmarks[0][133]],
    right: [results.faceLandmarks[0][362], results.faceLandmarks[0][263]]
  } : null;

  return {
    isLoading,
    error,
    results,
    quality,
    isBlinking,
    headPose,
    eyeLandmarks,
    engine: engineRef.current
  };
}
