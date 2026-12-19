import { useState } from 'react';
import { Layers, Mic, MicOff, Music, Play, Repeat, RotateCcw, Settings, Sparkles, Square, Usb, Volume2, Wifi } from 'lucide-react';
import type { Hand, MidiSourceStatus, PracticeMode } from '../types/music';

export type StudioViewMode = 'dual' | 'sheet' | 'falling';
export interface PracticeControlsProps {
  running: boolean; onStart: () => void; onStartWithMic: () => void; onReset: () => void;
  demoPlaying: boolean; onToggleDemo: () => void;
  viewMode: StudioViewMode; setViewMode: (m: StudioViewMode) => void;
  mode: PracticeMode; setMode: (m: PracticeMode) => void;
  hand: Hand; setHand: (h: Hand) => void;
  tempo: number; setTempo: (v: number) => void; baseBpm?: number;
  auto: boolean; setAuto: (v: boolean) => void;
  metronome: boolean; setMetronome: (v: boolean) => void;
  loop: [number, number]; maxMeasure: number; setLoop: (v: [number, number]) => void;
  connectMidi: () => void; connectBridge: () => void; micActive: boolean; onToggleMic: () => void;
  status?: MidiSourceStatus; lan: string[];
  showNoteNames?: boolean; onToggleNoteNames?: () => void;
}

export default function PracticeControls(props: PracticeControlsProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const viewOptions: { value: StudioViewMode; label: string; icon: typeof Layers }[] = [
    { value: 'dual', label: 'Dual', icon: Layers }, { value: 'sheet', label: 'Partitura', icon: Music }, { value: 'falling', label: 'Cascada', icon: Sparkles },
  ];
  const measures = Array.from({ length: Math.max(1, props.maxMeasure) }, (_, index) => index + 1);
  return <section className="studio-controls rounded-2xl border border-[#e2d5c1] bg-[#fffdf9] p-3 shadow-sm text-slate-800" aria-label="Controles del estudio">
    <div className="studio-control-row flex flex-wrap items-center gap-2">
      <button className="primary-button practice-button !bg-sky-700 hover:!bg-sky-800 !text-white px-4" onClick={props.onStart}>{props.running ? <><Square size={16}/> Evaluar toma</> : <><Play size={16} fill="currentColor"/> Practicar</>}</button>
      <button type="button" className={`listen-practice-button ${props.running && props.micActive ? 'is-listening' : ''}`} onClick={props.onStartWithMic} aria-pressed={props.running && props.micActive}>{props.running && props.micActive ? <><Mic size={16}/><span className="listening-dot"/>Escuchando…</> : <><Mic size={16}/>Tocar y escuchar</>}</button>
      {props.running && <button className="reset-button" onClick={props.onReset} aria-label="Reiniciar"><RotateCcw size={16}/></button>}
      <button className={`demo-button ${props.demoPlaying ? 'is-playing' : ''}`} onClick={props.onToggleDemo}>{props.demoPlaying ? <Square size={16}/> : <Volume2 size={17}/>} {props.demoPlaying ? 'Parar Demo' : 'Escuchar Demo'}</button>
      <div className="segmented-control" role="group" aria-label="Modo de práctica"><button className={props.mode === 'wait' ? 'selected' : ''} onClick={() => props.setMode('wait')}>Espera</button><button className={props.mode === 'tempo' ? 'selected' : ''} onClick={() => props.setMode('tempo')}>Tempo</button></div>
      <div className="tempo-stepper" role="group" aria-label="Velocidad del piano"><button type="button" aria-label="Reducir velocidad" disabled={props.tempo <= 40} onClick={() => props.setTempo(Math.max(40, props.tempo - 5))}>−</button><button type="button" className="tempo-stepper-readout" aria-label="Restablecer velocidad" onClick={() => props.setTempo(100)}>{props.tempo}% · {Math.round((props.baseBpm ?? 80) * props.tempo / 100)} BPM</button><button type="button" aria-label="Aumentar velocidad" disabled={props.tempo >= 130} onClick={() => props.setTempo(Math.min(130, props.tempo + 5))}>+</button></div>
      <div className="segmented-control hand-selector" role="group" aria-label="Selección de manos"><button type="button" className={props.hand === 'right' ? 'selected' : ''} aria-label="Solo mano derecha" aria-pressed={props.hand === 'right'} onClick={() => props.setHand('right')}>Der.</button><button type="button" className={props.hand === 'left' ? 'selected' : ''} aria-label="Solo mano izquierda" aria-pressed={props.hand === 'left'} onClick={() => props.setHand('left')}>Izq.</button><button type="button" className={props.hand === 'both' ? 'selected' : ''} aria-label="Ambas manos" aria-pressed={props.hand === 'both'} onClick={() => props.setHand('both')}>Ambas</button></div>
      <button className={`midi-connect ${props.micActive ? 'bg-emerald-500/20 text-emerald-800 shadow-[0_0_12px_rgba(16,185,129,.35)]' : ''}`} onClick={props.onToggleMic}>{props.micActive ? <Mic size={15}/> : <MicOff size={15}/>} Micrófono (sin cable)</button>
      <button className="midi-connect" onClick={() => setSettingsOpen(true)}>{props.status?.connected ? 'MIDI conectado' : 'Teclado: Táctil'}</button>
      <button className="midi-connect" aria-expanded={settingsOpen} onClick={() => setSettingsOpen((open) => !open)}><Settings size={15}/> Ajustes · {Math.round(80 * props.tempo / 100)} BPM</button>
    </div>
    {settingsOpen && <div className="mt-4 grid gap-4 rounded-xl border border-[#e2d5c1] bg-[#e8decb] p-4">
      <div className="control-section"><div className="control-label">Visualización</div><div className="view-switcher" role="group" aria-label="Modo de visualización">{viewOptions.map(({ value, label, icon: Icon }) => <button key={value} className={props.viewMode === value ? 'selected' : ''} aria-pressed={props.viewMode === value} onClick={() => props.setViewMode(value)}><Icon size={15}/>{label}</button>)}</div><button type="button" className="note-name-toggle" aria-pressed={props.showNoteNames ?? false} onClick={props.onToggleNoteNames}>Nombres en notas</button></div>
      <div className="control-section tempo-section"><label className="tempo-label" htmlFor="studio-tempo">Tempo <strong>{Math.round(80 * props.tempo / 100)} <small>BPM</small></strong></label><input id="studio-tempo" type="range" min="40" max="130" value={props.tempo} onChange={(event) => props.setTempo(Number(event.target.value))}/><div className="tempo-bounds"><span>40%</span><span>{props.tempo}%</span><span>130%</span></div></div>
      <div className="toggle-row"><label><input type="checkbox" checked={props.auto} onChange={(event) => props.setAuto(event.target.checked)}/><span><Sparkles size={15}/> Auto +5%</span></label><label><input type="checkbox" checked={props.metronome} onChange={(event) => props.setMetronome(event.target.checked)}/><span><Music size={15}/> Metrónomo</span></label></div>
      <div className="control-section loop-section"><div className="control-label"><Repeat size={14}/> Bucle A–B</div><div className="loop-selects"><label>A<select value={props.loop[0]} onChange={(event) => props.setLoop([Number(event.target.value), props.loop[1]])}>{measures.map((n) => <option key={n} value={n}>Compás {n}</option>)}</select></label><span>→</span><label>B<select value={props.loop[1]} onChange={(event) => props.setLoop([props.loop[0], Number(event.target.value)])}>{measures.map((n) => <option key={n} value={n}>Compás {n}</option>)}</select></label></div></div>
      <div className="midi-strip"><button className="midi-connect" onClick={props.connectMidi}><Usb size={15}/> MIDI USB</button><button className="midi-connect" onClick={props.connectBridge}><Wifi size={15}/> Wi-Fi iPad</button><button className={`midi-connect ${props.micActive ? 'bg-emerald-500/20 text-emerald-800 shadow-[0_0_12px_rgba(16,185,129,.35)]' : ''}`} onClick={props.onToggleMic}>{props.micActive ? <Mic size={15}/> : <MicOff size={15}/>} Micrófono (sin cable)</button><span className="midi-status"><i className={props.status?.connected ? 'connected' : ''}/>{props.status?.message ?? 'MIDI desconectado'}</span>{props.lan.map((address) => <small className="lan-address" key={address}>{address}</small>)}</div>
    </div>}
  </section>;
}
