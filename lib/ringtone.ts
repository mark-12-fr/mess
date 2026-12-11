"use client";

let context: AudioContext | null = null;
let loopTimer: ReturnType<typeof setInterval> | null = null;
let currentMode: "incoming" | "outgoing" | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioContextClass =
    window.AudioContext ??
    (
      window as typeof window & {
        webkitAudioContext?: typeof AudioContext;
      }
    ).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!context) context = new AudioContextClass();
  if (context.state === "suspended") void context.resume();
  return context;
}

function tone(
  audio: AudioContext,
  frequency: number,
  start: number,
  length: number,
  volume = 0.07,
) {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.04);
  gain.gain.setValueAtTime(volume, start + length - 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + length + 0.02);
}

function playPattern(mode: "incoming" | "outgoing") {
  const audio = getContext();
  if (!audio) return;
  const now = audio.currentTime;
  if (mode === "incoming") {
    tone(audio, 659.25, now, 0.22, 0.06);
    tone(audio, 783.99, now + 0.24, 0.22, 0.06);
    tone(audio, 987.77, now + 0.48, 0.38, 0.05);
  } else {
    tone(audio, 440, now, 1.1, 0.035);
    tone(audio, 480, now, 1.1, 0.025);
  }
}

export function startRingtone(mode: "incoming" | "outgoing") {
  stopRingtone();
  if (typeof window === "undefined") return;
  currentMode = mode;
  playPattern(mode);
  const interval = mode === "incoming" ? 2200 : 3000;
  loopTimer = setInterval(() => {
    if (currentMode) playPattern(currentMode);
  }, interval);
}

export function stopRingtone() {
  currentMode = null;
  if (loopTimer) {
    clearInterval(loopTimer);
    loopTimer = null;
  }
}

export function playMessagePop() {
  const audio = getContext();
  if (!audio) return;
  const now = audio.currentTime;
  tone(audio, 880, now, 0.09, 0.025);
  tone(audio, 1174.66, now + 0.08, 0.12, 0.02);
}

export function playCallEndedTone() {
  const audio = getContext();
  if (!audio) return;
  const now = audio.currentTime;
  tone(audio, 523.25, now, 0.16, 0.04);
  tone(audio, 392, now + 0.18, 0.26, 0.035);
}
