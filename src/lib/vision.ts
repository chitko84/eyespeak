import { FaceLandmarker, FilesetResolver, FaceLandmarkerResult } from "@mediapipe/tasks-vision";
import { AppConfig } from "@/config/AppConfig";
import { Logger } from "@/utils/logger";

export interface GazeData {
  x: number;
  y: number;
  isBlinking: boolean;
  eyeOpenRatio: number;
  headPose: {
    pitch: number; // up/down
    yaw: number;   // left/right
    roll: number;  // tilt
  };
  quality: {
    distance: "too-close" | "too-far" | "just-right";
    lighting: "good" | "too-dark" | "backlit";
    faceDetected: boolean;
  };
}

export class VisionEngine {
  private faceLandmarker: FaceLandmarker | null = null;
  private lastResults: FaceLandmarkerResult | null = null;
  private lastVideoTime = -1;
  private brightnessCanvas: HTMLCanvasElement | null = null;
  private brightnessCtx: CanvasRenderingContext2D | null = null;

  private initialized = false;
  private initializing = false;

  async init() {
    if (this.initialized || this.initializing) return;
    this.initializing = true;

    Logger.logInfo("VisionEngine", "Initializing vision engine...");
    const filesetResolver = await FilesetResolver.forVisionTasks(
      AppConfig.models.mediaPipe.wasmLoader
    );
    const originalLog = console.log;
    const originalInfo = console.info;
    const originalWarn = console.warn;
    
    const suppressLog = () => {
      console.log = () => {};
      console.info = () => {};
      console.warn = () => {};
      console.debug = () => {};
    };

    const restoreLog = () => {
      console.log = originalLog;
      console.info = originalInfo;
      console.warn = originalWarn;
      console.debug = originalLog;
    };

    try {
      suppressLog();
      this.faceLandmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath: AppConfig.models.mediaPipe.faceLandmarker,
          delegate: "GPU"
        },
        outputFaceBlendshapes: true,
        runningMode: "VIDEO",
        numFaces: 1
      });
      restoreLog();
      this.initialized = true;
    } catch (e) {
      restoreLog();
      Logger.logInfo("VisionEngine", "GPU delegate failed, falling back to CPU.");
      try {
        suppressLog();
        this.faceLandmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
          baseOptions: {
            modelAssetPath: AppConfig.models.mediaPipe.faceLandmarker,
            delegate: "CPU"
          },
          outputFaceBlendshapes: true,
          runningMode: "VIDEO",
          numFaces: 1
        });
        restoreLog();
        this.initialized = true;
      } catch (innerError) {
        restoreLog();
        Logger.logError("VisionEngine", innerError);
        throw innerError;
      }
    } finally {
      this.initializing = false;
    }

    this.brightnessCanvas = document.createElement("canvas");
    this.brightnessCanvas.width = 40; // Small resolution for fast brightness check
    this.brightnessCanvas.height = 30;
    this.brightnessCtx = this.brightnessCanvas.getContext("2d", { willReadFrequently: true });

    Logger.logInfo("VisionEngine", "Vision engine ready.");
  }

  processVideoFrame(video: HTMLVideoElement): GazeData | null {
    const results = this.detectRaw(video);
    const lighting = this.checkLighting(video);
    
    if (!results || !results.faceLandmarks || results.faceLandmarks.length === 0) {
      return {
        x: 0.5, y: 0.5, isBlinking: false, eyeOpenRatio: 1,
        headPose: { pitch: 0, yaw: 0, roll: 0 },
        quality: { distance: "too-far", lighting, faceDetected: false }
      };
    }
    
    const baseData = this.analyzeResults(results);
    if (!baseData) return null;

    // Estimate distance based on face bounding box width
    // Indices for face edges: 234 (right edge), 454 (left edge)
    const landmarks = results.faceLandmarks[0];
    const faceWidth = Math.abs(landmarks[454].x - landmarks[234].x);
    
    let distance: "too-close" | "too-far" | "just-right" = "just-right";
    if (faceWidth > 0.6) distance = "too-close";
    if (faceWidth < 0.25) distance = "too-far";

    return {
      ...baseData,
      quality: {
        distance,
        lighting,
        faceDetected: true
      }
    };
  }

  private checkLighting(video: HTMLVideoElement): "good" | "too-dark" | "backlit" {
    if (!this.brightnessCtx || video.readyState < 2) return "good";
    
    this.brightnessCtx.drawImage(video, 0, 0, 40, 30);
    const data = this.brightnessCtx.getImageData(0, 0, 40, 30).data;
    
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) {
      const avg = (data[i] + data[i+1] + data[i+2]) / 3;
      sum += avg;
    }
    
    const avgBrightness = sum / (40 * 30);
    
    if (avgBrightness < 40) return "too-dark";
    if (avgBrightness > 200) return "backlit";
    return "good";
  }

  detectRaw(video: HTMLVideoElement): FaceLandmarkerResult | null {
    if (!this.faceLandmarker) return null;

    const startTimeMs = performance.now();
    if (this.lastVideoTime === video.currentTime) return this.lastResults;
    this.lastVideoTime = video.currentTime;

    this.lastResults = this.faceLandmarker.detectForVideo(video, startTimeMs);
    return this.lastResults;
  }

  getLastResults(): FaceLandmarkerResult | null {
    return this.lastResults;
  }

  private analyzeResults(results: FaceLandmarkerResult): Omit<GazeData, "quality"> | null {
    if (!results.faceLandmarks || results.faceLandmarks.length === 0) return null;

    const landmarks = results.faceLandmarks[0];
    
    let eyeOpenRatio = 1.0;
    let isBlinking = false;

    if (results.faceBlendshapes && results.faceBlendshapes.length > 0) {
      const shapes = results.faceBlendshapes[0].categories;
      const leftBlink = shapes.find(c => c.categoryName === "eyeBlinkLeft")?.score || 0;
      const rightBlink = shapes.find(c => c.categoryName === "eyeBlinkRight")?.score || 0;
      
      eyeOpenRatio = 1 - (leftBlink + rightBlink) / 2;
      isBlinking = leftBlink > AppConfig.vision.earThreshold && rightBlink > AppConfig.vision.earThreshold;
    }

    // Iris tracking: 468 (Left Iris Center), 473 (Right Iris Center)
    const leftIris = landmarks[468];
    const rightIris = landmarks[473];
    
    // Head Pose Estimation
    // Landmarks: Nose Tip (1), Face Center (derived from eyes/mouth)
    const leftEyeInner = landmarks[133];
    const rightEyeInner = landmarks[362];
    const noseTip = landmarks[1];
    
    const eyeCenter = {
      x: (leftEyeInner.x + rightEyeInner.x) / 2,
      y: (leftEyeInner.y + rightEyeInner.y) / 2
    };

    // Yaw: Nose horizontal displacement from eye center
    const yaw = (noseTip.x - eyeCenter.x) * 10;
    // Pitch: Nose vertical displacement from eye center
    // Corrected for a "neutral" offset if needed, but nose is naturally below eyes
    const pitch = (noseTip.y - eyeCenter.y - 0.05) * 10;
    // Roll: Eye tilt
    const roll = Math.atan2(rightEyeInner.y - leftEyeInner.y, rightEyeInner.x - leftEyeInner.x);

    return {
      x: (leftIris.x + rightIris.x) / 2,
      y: (leftIris.y + rightIris.y) / 2,
      isBlinking,
      eyeOpenRatio,
      headPose: { pitch, yaw, roll }
    };
  }
}
