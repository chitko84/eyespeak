/**
 * Types related to eye blink detection events.
 */

export type BlinkType = "single" | "double" | "long";

export interface BlinkEvent {
  timestamp: number;
  duration: number;
  type: BlinkType;
}
