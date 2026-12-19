import { useState } from 'react';
import { isBlackKey, midiToNoteName } from '../types/music';
import type { ExpectedNote, Hand } from '../types/music';

export interface VirtualKeyboardProps {
  pressed: number[];
  expected: ExpectedNote[];
  demoPitches?: { pitch: number; hand: Hand }[];
  sustain: boolean;
  onNote: (pitch: number, on: boolean) => void;
  onSustain: (down: boolean) => void;
  docked?: boolean;
  collapsed?: boolean;
  onToggleDock?: () => void;
  onToggleCollapse?: () => void;
}

export default function VirtualKeyboard({ pressed, expected, demoPitches = [], sustain, onNote, onSustain, docked = true, collapsed = docked, onToggleDock, onToggleCollapse }: VirtualKeyboardProps) {
  const [pedalToggle, setPedalToggle] = useState(false);
  const sustainDown = sustain || pedalToggle;
  const keys = Array.from({ length: 49 }, (_, index) => index + 36);

  function togglePedal() {
    const next = !sustainDown;
    setPedalToggle(next);
    onSustain(next);
  }

  return (
    <section className={`keyboard-deck !border-[#e2d5c1] !bg-stone-200/80 ${docked ? 'keyboard-docked' : ''}`} aria-label="Teclado de concierto">
      <header className="keyboard-dock-header"><span>♪ En directo · notas esperadas y teclas iluminadas</span><div>{docked && <button type="button" className={`inline-sustain ${sustainDown ? 'active' : ''}`} aria-pressed={sustainDown} onClick={togglePedal}>Sustain {sustainDown ? 'ON' : 'OFF'}</button>}<button type="button" aria-pressed={docked} onClick={onToggleDock}>{docked ? 'Fijado' : 'Fijar abajo'}</button><button type="button" aria-expanded={!collapsed} onClick={onToggleCollapse}>{collapsed ? 'Mostrar piano' : 'Plegar piano'}</button></div></header>
      {!collapsed && <><div className="keyboard-scroll">
        <div className="keyboard" aria-label="Teclado virtual de Do2 a Do6">
          {keys.map((pitch) => {
            const note = expected.find((item) => item.pitch === pitch);
            const demo = demoPitches.find((item) => item.pitch === pitch);
            const active = pressed.includes(pitch);
            const black = isBlackKey(pitch);
            const matching = Boolean(note);
            const statusClass = active
              ? matching ? 'key-match' : expected.length ? 'key-wrong' : 'key-free'
              : demo ? 'key-demo' : note ? `key-expected ${note.hand === 'left' ? 'left' : 'right'}` : '';
            const octaveMarker = !black && pitch % 12 === 0;

            return (
              <button
                key={pitch}
                type="button"
                aria-label={`${midiToNoteName(pitch)}${note?.fingering ? `, dedo ${note.fingering}` : ''}`}
                aria-pressed={active}
                className={`piano-key ${black ? 'black-key !bg-slate-800 !text-white' : 'white-key !border-[#e2d5c1] !bg-[#e3ebf3] !text-slate-500'} ${statusClass}`}
                onPointerDown={(event) => { event.preventDefault(); onNote(pitch, true); }}
                onPointerUp={() => onNote(pitch, false)}
                onPointerLeave={() => { if (active) onNote(pitch, false); }}
                onContextMenu={(event) => event.preventDefault()}
              >
                {note?.fingering !== undefined && <span className="finger-badge">{note.fingering}</span>}
                {octaveMarker && <span className="octave-marker">C{Math.floor(pitch / 12) - 1}</span>}
              </button>
            );
          })}
        </div>
      </div>
      <button
        type="button"
        className={`pedal-bar !border-[#e2d5c1] !bg-[#e3ebf3] !text-slate-700 ${sustainDown ? 'active !bg-[#e8decb] !text-slate-800' : ''}`}
        aria-pressed={sustainDown}
        onPointerDown={(event) => { event.preventDefault(); setPedalToggle(false); onSustain(true); }}
        onPointerUp={() => { setPedalToggle(false); onSustain(false); }}
        onPointerLeave={() => { if (!pedalToggle) onSustain(false); }}
        onClick={togglePedal}
      >
        <span className="pedal-indicator" />
        <span><strong>Pedal Sustain</strong><small>CC64 · {sustainDown ? 'Activado' : 'Mantén pulsado o toca para activar'}</small></span>
        <span className="pedal-state">{sustainDown ? 'ON' : 'OFF'}</span>
      </button></>}
    </section>
  );
}
