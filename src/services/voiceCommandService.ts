import { Logger } from "@/utils/logger";
import { TTSService } from "./ttsService";

class VoiceCommandServiceImpl {
  private recognition: any = null;
  private isListening = false;
  private onCommandCallback: ((cmd: string) => void) | null = null;

  constructor() {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = true;
      this.recognition.interimResults = false;
      this.recognition.lang = 'en-US';

      this.recognition.onresult = (event: any) => {
        const last = event.results.length - 1;
        const command = event.results[last][0].transcript.toLowerCase().trim();
        Logger.logInfo("VoiceCommandService", `Heard: ${command}`);
        this.processCommand(command);
      };

      this.recognition.onerror = (event: any) => {
        Logger.logError("VoiceCommandService", `Recognition error: ${event.error}`);
        if (event.error === 'network') {
          this.stop();
        }
      };
      
      this.recognition.onend = () => {
        if (this.isListening) {
          this.recognition.start(); // Restart if still listening
        }
      };
    }
  }

  start(onCommand: (cmd: string) => void) {
    if (!this.recognition || this.isListening) return;
    this.onCommandCallback = onCommand;
    try {
      this.recognition.start();
      this.isListening = true;
      Logger.logInfo("VoiceCommandService", "Started listening");
    } catch (e) {
      Logger.logError("VoiceCommandService", "Start failed");
    }
  }

  stop() {
    if (!this.recognition || !this.isListening) return;
    this.isListening = false;
    this.recognition.stop();
    Logger.logInfo("VoiceCommandService", "Stopped listening");
  }

  private processCommand(text: string) {
    const commands = ["help", "water", "yes", "no", "stop", "bed", "modes"];
    const found = commands.find(c => text.includes(c));
    
    if (found) {
      if (found === "stop") {
        TTSService.stop();
      } else if (found === "help") {
        TTSService.speak("Help requested.");
      } else if (found === "water") {
        TTSService.speak("I need some water.");
      }
      
      if (this.onCommandCallback) {
        this.onCommandCallback(found);
      }
    }
  }
}

export const VoiceCommandService = new VoiceCommandServiceImpl();
