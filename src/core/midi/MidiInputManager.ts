import type { MidiEvent, MidiSourceStatus } from '../../types/music';
import { MicrophonePitchTracker } from './MicrophonePitchDetector';

export function parseRawMidiMessage(data: Uint8Array, timestamp: number, source: MidiEvent['source']): MidiEvent | null {
  if (!(data instanceof Uint8Array) || data.length < 1 || !Number.isFinite(timestamp)) return null;
  const status = data[0]; const command = status & 0xf0; const channel = status & 0x0f;
  if ((command === 0x80 || command === 0x90) && data.length >= 3 && data[1] <= 127 && data[2] <= 127) {
    return { type: command === 0x80 || data[2] === 0 ? 'noteoff' : 'noteon', pitch: data[1], velocity: data[2], timestamp, channel, source };
  }
  if (command === 0xb0 && data.length >= 3 && data[1] <= 127 && data[2] <= 127) return { type: 'cc', pitch: 0, velocity: data[2], timestamp, channel, ccNumber: data[1], ccValue: data[2], source };
  return null;
}

type StatusCallback = (status: MidiSourceStatus) => void;
export class MidiInputManager {
  private eventListeners = new Set<(event: MidiEvent) => void>();
  private statusListeners = new Set<StatusCallback>();
  private cleanups: (() => void)[] = [];
  private socket: WebSocket | null = null;
  private notes = new Set<number>();
  private sustain = false;
  private microphone = new MicrophonePitchTracker();
  onEvent(cb: (event: MidiEvent) => void): () => void { this.eventListeners.add(cb); return () => this.eventListeners.delete(cb); }
  onStatusChange(cb: StatusCallback): () => void { this.statusListeners.add(cb); return () => this.statusListeners.delete(cb); }
  private status(source: MidiEvent['source'], connected: boolean, message?: string) { const value = { source, connected, message }; this.statusListeners.forEach(cb => cb(value)); }
  private emit(event: MidiEvent) { if (event.type === 'noteon') this.notes.add(event.pitch); else if (event.type === 'noteoff') this.notes.delete(event.pitch); else if (event.ccNumber === 64) this.sustain = (event.ccValue ?? 0) >= 64; this.eventListeners.forEach(cb => cb(event)); }
  getActiveNotes(): Set<number> { return new Set(this.notes); }
  isSustainDown(): boolean { return this.sustain; }
  async connectWebMidi(): Promise<void> {
    const nav = typeof navigator === 'undefined' ? undefined : navigator as Navigator & { requestMIDIAccess?: () => Promise<MIDIAccess> };
    if (!nav?.requestMIDIAccess) { this.status('webmidi', false, 'Web MIDI no está disponible. En iPad, usa Web MIDI Browser o un puente MIDI por Wi‑Fi.'); return; }
    try { const access = await nav.requestMIDIAccess(); for (const input of access.inputs.values()) { const handler = (e: MIDIMessageEvent) => { const event = e.data && parseRawMidiMessage(e.data, e.timeStamp, 'webmidi'); if (event) this.emit(event); }; input.addEventListener('midimessage', handler); this.cleanups.push(() => input.removeEventListener('midimessage', handler)); } this.status('webmidi', true, 'MIDI conectado.'); }
    catch { this.status('webmidi', false, 'No se pudo acceder a MIDI. Prueba Web MIDI Browser o un puente MIDI por Wi‑Fi.'); }
  }
  connectWebSocket(url: string): void {
    try { const socket = new WebSocket(url); this.socket = socket; socket.onopen = () => this.status('websocket', true, 'Puente MIDI conectado.'); socket.onclose = () => this.status('websocket', false, 'Puente MIDI desconectado; se reconectará al volver a abrirlo.'); socket.onerror = () => this.status('websocket', false, 'Error en el puente MIDI.'); socket.onmessage = e => { try { const obj = JSON.parse(String(e.data)); if (['noteon','noteoff','cc'].includes(obj.type) && Number.isFinite(obj.timestamp)) this.emit({ ...obj, source: 'websocket' } as MidiEvent); } catch { /* malformed bridge message */ } }; }
    catch { this.status('websocket', false, 'No se pudo conectar al puente MIDI.'); }
  }
  emitVirtualNoteOn(pitch: number, velocity = 100): void { this.emit({ type: 'noteon', pitch, velocity, timestamp: Date.now(), channel: 0, source: 'virtual' }); }
  emitVirtualNoteOff(pitch: number): void { this.emit({ type: 'noteoff', pitch, velocity: 0, timestamp: Date.now(), channel: 0, source: 'virtual' }); }
  emitVirtualSustain(down: boolean): void { this.emit({ type: 'cc', pitch: 0, velocity: down ? 127 : 0, timestamp: Date.now(), channel: 0, ccNumber: 64, ccValue: down ? 127 : 0, source: 'virtual' }); }
  async connectMicrophone(): Promise<void> { await this.microphone.start(event => this.emit(event), status => this.status(status.source, status.connected, status.message)); }
  stopMicrophone(): void { this.microphone.stop(); }
  disconnectAll(): void { this.stopMicrophone(); this.cleanups.splice(0).forEach(fn => fn()); if (this.socket) { this.socket.onclose = null; this.socket.close(); this.socket = null; } this.notes.clear(); this.sustain = false; }
}
