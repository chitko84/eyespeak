# EyeSpeak Testing Documentation

## 1. Unit Testing Scenarios (Utils)
- **Gaze Estimation**: Verify gaze mapping logic with various calibration offsets.
- **Blink Detection**: Test sensitivity thresholds (10% vs 90%).
- **TTS Service**: Test queuing and ElevenLabs fallback logic.

## 2. Component Smoke Tests
- [ ] App launches and enters Home screen.
- [ ] Calibration view successfully opens and starts webcam.
- [ ] Grid mode selects cards on dwell.
- [ ] Keyboard mode allows typing and speaking.
- [ ] Settings can change theme and language.

## 3. Real-World Test Scenarios
### Lighting Conditions
- **Bright**: Direct sunlight (Check for face mesh stability).
- **Dim**: Night lighting (Verify "Too dark" prompts).
- **Backlit**: Window behind user (Verify guidance prompts).

### User Accessibility
- **Eye Conditions**: Test with glasses vs no glasses.
- **Angles**: Mounting tablet at 15°, 30°, and 45° angles.
- **Distance**: 30cm, 50cm (Optimal), 100cm (Test far detection).

## 4. Performance Benchmarks
- **Initial Load**: Target < 2s for PWA shell.
- **Face Mesh Latency**: Target < 50ms per frame.
- **Re-render count**: Monitor `GridMode` while gazing.

## 5. Offline Verification
- [ ] Disable WiFi.
- [ ] Refresh app -> Assets should load from Cache.
- [ ] Verify core features still function.
- [ ] Re-enable WiFi -> Verify any queued actions sync.
