/**
 * Utility for providing voice guidance via Web Speech API.
 */
export class SpeechService {
  private static synth = typeof window !== "undefined" ? window.speechSynthesis : null;
  private static lastMessage = "";
  private static lastTime = 0;

  /**
   * Speaks a message if it hasn't been spoken recently.
   * @param text Message to speak
   * @param throttle ms to wait before repeating the SAME message
   */
  static speak(text: string, throttle = 3000) {
    if (!this.synth) return;

    const now = Date.now();
    if (text === this.lastMessage && now - this.lastTime < throttle) {
      return;
    }

    // Cancel current speech to prioritize newest guidance
    this.synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    
    this.lastMessage = text;
    this.lastTime = now;
    
    this.synth.speak(utterance);
  }

  static stop() {
    this.synth?.cancel();
  }
}
