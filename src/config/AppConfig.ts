export const AppConfig = {
  // Models & APIs
  models: {
    gemini: "gemini-3-flash-preview",
    mediaPipe: {
      wasmLoader: "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.34/wasm",
      faceLandmarker: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task"
    }
  },

  // Timing & Thresholds
  vision: {
    earThreshold: 0.2, // EAR value below which a blink is registered
    blinkMinDuration: 2, // minimum consecutive frames for a blink
    singleBlinkMaxTime: 300, // ms
    doubleBlinkMaxWindow: 500, // ms
    longBlinkThreshold: 500, // ms
    selectionDwellTime: 1.5, // Seconds to dwell on a phrase before selection
    smoothingFactor: 0.85, // 0 to 1 (higher = smoother but more lag)
    frameRate: 30, // Preview frame rate
    processingFrameRate: 10, // Targeted detections per second (frame skipping)
    performanceMonitoring: false, // Whether to log FPS and latency
  },

  // UI & Layout
  ui: {
    grid: {
      rows: 4,
      cols: 2
    },
    reticle: {
      stiffness: 300,
      damping: 30,
      mass: 0.5
    },
    colors: {
      primary: "#2563eb",
      success: "#10b981",
      danger: "#ef4444",
      warning: "#f59e0b"
    }
  },

  // Phrases
  phrases: [
    { id: "yes", text: "YES", color: "bg-green-600" },
    { id: "no", text: "NO", color: "bg-red-600" },
    { id: "water", text: "WATER", color: "bg-blue-600" },
    { id: "food", text: "FOOD", color: "bg-orange-600" },
    { id: "help", text: "HELP", color: "bg-yellow-600" },
    { id: "pain", text: "PAIN", color: "bg-purple-600" },
    { id: "toilet", text: "TOILET", color: "bg-teal-600" },
    { id: "tired", text: "TIRED", color: "bg-gray-600" },
  ],

  // Feature Flags
  features: {
    enableGazePointer: true,
    enableAI: true,
    enableHistory: true,
    enableTextToSpeech: true,
    enableLogging: true
  }
};
