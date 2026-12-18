import type { MidiEvent, MidiSourceStatus } from '../../types/music';

export function frequencyToMidi(hz: number): number | null {
  if (!Number.isFinite(hz) || hz < 27.5 || hz > 4186) return null;
  const midi = Math.round(69 + 12 * Math.log2(hz / 440));
  return midi >= 21 && midi <= 108 ? midi : null;
}

export function detectPitchHz(buffer: Float32Array, sampleRate: number, rmsThreshold = 0.015): { hz: number; rms: number; confidence: number } | null {
  if (buffer.length < 3 || !Number.isFinite(sampleRate) || sampleRate <= 0) return null;
  let energy = 0;
  for (const sample of buffer) energy += sample * sample;
  const rms = Math.sqrt(energy / buffer.length);
  if (rms < rmsThreshold) return null;
  const minLag = Math.max(2, Math.floor(sampleRate / 1200));
  const maxLag = Math.min(Math.floor(sampleRate / 55), Math.floor(buffer.length / 2));
  if (maxLag <= minLag) return null;
  const difference = new Float64Array(maxLag + 1);
  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0;
    for (let i = 0; i < buffer.length - lag; i++) { const delta = buffer[i] - buffer[i + lag]; sum += delta * delta; }
    difference[lag] = sum;
  }
  let running = 0;
  const cmnd = new Float64Array(maxLag + 1);
  for (let lag = minLag; lag <= maxLag; lag++) { running += difference[lag]; cmnd[lag] = difference[lag] * (lag - minLag + 1) / (running || 1); }
  let best = -1;
  for (let lag = minLag; lag <= maxLag; lag++) {
    if (cmnd[lag] < 0.15) { while (lag + 1 <= maxLag && cmnd[lag + 1] < cmnd[lag]) lag++; best = lag; break; }
  }
  if (best < 0) { let lowest = Infinity; for (let lag = minLag; lag <= maxLag; lag++) if (cmnd[lag] < lowest) { lowest = cmnd[lag]; best = lag; } }
  if (best < 0 || cmnd[best] > 0.35) return null;
  const left = cmnd[Math.max(minLag, best - 1)], center = cmnd[best], right = cmnd[Math.min(maxLag, best + 1)];
  const shift = left + right - 2 * center ? 0.5 * (left - right) / (left + right - 2 * center) : 0;
  const hz = sampleRate / (best + Math.max(-0.5, Math.min(0.5, shift)));
  return hz >= 55 && hz <= 1200 ? { hz, rms, confidence: Math.max(0, Math.min(1, 1 - center)) } : null;
}

export class MicrophonePitchTracker {
  private candidate: number | null = null;
  private candidateCount = 0;
  private activePitch: number | null = null;
  private silenceCount = 0;
  private stream: MediaStream | null = null;
  private context: AudioContext | null = null;
  private frame = 0;
  private onStatus?: (status: MidiSourceStatus) => void;
  processFrame(buffer: Float32Array, sampleRate: number, timestampMs: number): MidiEvent[] {
    const detected = detectPitchHz(buffer, sampleRate);
    const pitch = detected && frequencyToMidi(detected.hz);
    const events: MidiEvent[] = [];
    if (pitch === null || pitch === undefined) {
      this.candidate = null; this.candidateCount = 0; this.silenceCount++;
      if (this.activePitch !== null && this.silenceCount >= 3) { events.push({ type: 'noteoff', pitch: this.activePitch, velocity: 0, timestamp: timestampMs, channel: 0, source: 'microphone' }); this.activePitch = null; }
    } else {
      this.silenceCount = 0;
      if (pitch !== this.candidate) { this.candidate = pitch; this.candidateCount = 1; } else this.candidateCount++;
      if (this.activePitch !== null && this.activePitch !== pitch) { events.push({ type: 'noteoff', pitch: this.activePitch, velocity: 0, timestamp: timestampMs, channel: 0, source: 'microphone' }); this.activePitch = null; }
      if (this.activePitch === null && this.candidateCount >= 2) { this.activePitch = pitch; events.push({ type: 'noteon', pitch, velocity: Math.max(40, Math.min(115, Math.round(40 + detected!.rms * 300))), timestamp: timestampMs, channel: 0, source: 'microphone' }); }
    }
    return events;
  }
  async start(onEvent: (e: MidiEvent) => void, onStatus: (s: MidiSourceStatus) => void): Promise<void> {
    this.onStatus = onStatus;
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      this.context = new AudioContext(); const analyser = this.context.createAnalyser(); analyser.fftSize = 2048;
      this.context.createMediaStreamSource(this.stream).connect(analyser);
      const buffer = new Float32Array(analyser.fftSize);
      onStatus({ source: 'microphone', connected: true, message: 'Micrófono activo (sin cable)' });
      const poll = () => { if (!this.context) return; analyser.getFloatTimeDomainData(buffer); this.processFrame(buffer, this.context.sampleRate, performance.now()).forEach(onEvent); this.frame = requestAnimationFrame(poll); };
      this.frame = requestAnimationFrame(poll);
    } catch (error) { const message = error instanceof Error && error.name === 'NotAllowedError' ? 'Permite el acceso al micrófono para tocar sin cable.' : 'No se pudo activar el micrófono. Comprueba los permisos del navegador.'; onStatus({ source: 'microphone', connected: false, message }); }
  }
  stop(): void { cancelAnimationFrame(this.frame); this.frame = 0; this.stream?.getTracks().forEach(track => track.stop()); this.stream = null; const context = this.context; this.context = null; if (context && context.state !== 'closed') void context.close(); this.onStatus?.({ source: 'microphone', connected: false, message: 'Micrófono desconectado.' }); }
}
