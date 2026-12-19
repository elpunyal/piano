import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App, { APP_VERSION } from './App';
import LessonStepper from './components/LessonStepper';
import SheetMusicViewer from './components/SheetMusicViewer';
import { ALL_SCORES } from './curriculum/curriculumData';

const { osmdInstances } = vi.hoisted(() => ({ osmdInstances: [] as Array<{ Zoom: number; cursor: { show: () => void; reset: ReturnType<typeof vi.fn>; next: ReturnType<typeof vi.fn>; GNotesUnderCursor?: () => Array<{ getSVGGElement?: () => SVGElement }> } }> }));
vi.mock('opensheetmusicdisplay', () => ({ OpenSheetMusicDisplay: class { cursor = { show: vi.fn(), reset: vi.fn(), next: vi.fn(), GNotesUnderCursor: vi.fn(() => []) }; Zoom = 1; async load() {} render() { return undefined; } constructor(_host: HTMLElement, _options: unknown) { osmdInstances.push(this); } } }));

describe('SheetMusicViewer demo cursor', () => {
  it('moves once per distinct beat when a grand-staff chord advances', async () => {
    localStorage.clear();
    const base = ALL_SCORES[0].expectedNotes[0];
    const score = { ...ALL_SCORES[0], expectedNotes: [
      { ...base, id: 'right-0', pitch: 60, hand: 'right' as const, startBeat: 0 },
      { ...base, id: 'left-0', pitch: 48, hand: 'left' as const, startBeat: 0 },
      { ...base, id: 'right-1', pitch: 62, hand: 'right' as const, startBeat: 1 },
    ] };
    const view = render(<SheetMusicViewer score={score} step={0} loop={[1, 1]} currentBeat={0} />);
    await waitFor(() => expect(osmdInstances.length).toBeGreaterThan(0));
    const cursor = osmdInstances.at(-1)!.cursor;
    expect(cursor.next).toHaveBeenCalledTimes(0);

    view.rerender(<SheetMusicViewer score={score} step={2} loop={[1, 1]} currentBeat={1} />);
    await waitFor(() => expect(cursor.next).toHaveBeenCalledTimes(1));
    expect(cursor.next).toHaveBeenCalledTimes(1);
  });

  it('advances the demo cursor without resetting at step zero and highlights only current SVG notes', async () => {
    localStorage.clear();
    const base = ALL_SCORES[0].expectedNotes[0];
    const score = { ...ALL_SCORES[0], expectedNotes: [
      { ...base, id: 'beat-0', startBeat: 0 },
      { ...base, id: 'beat-1', startBeat: 1 },
    ] };
    const previous = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    const active = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    const view = render(<SheetMusicViewer score={score} step={0} loop={[1, 1]} currentBeat={0} demoPlaying isDemoPlaying />);
    await waitFor(() => expect(osmdInstances.length).toBeGreaterThan(0));
    const cursor = osmdInstances.at(-1)!.cursor;
    document.querySelector('.osmd-sheet')?.append(previous, active);
    cursor.GNotesUnderCursor = vi.fn(() => [{ getSVGGElement: () => previous }]);
    view.rerender(<SheetMusicViewer score={score} step={0} loop={[1, 1]} currentBeat={1} demoPlaying isDemoPlaying />);
    await waitFor(() => expect(cursor.next).toHaveBeenCalledTimes(1));
    expect(cursor.reset).toHaveBeenCalledTimes(1);
    expect(previous.classList.contains('osmd-note-active')).toBe(true);
    cursor.GNotesUnderCursor = vi.fn(() => [{ getSVGGElement: () => active }]);
    view.rerender(<SheetMusicViewer score={score} step={0} loop={[1, 1]} currentBeat={2} demoPlaying isDemoPlaying />);
    await waitFor(() => expect(active.classList.contains('osmd-note-active')).toBe(true));
    expect(previous.classList.contains('osmd-note-active')).toBe(false);
  });

  it('keeps held notes highlighted for their full beat duration', async () => {
    localStorage.clear();
    const base = ALL_SCORES[0].expectedNotes[0];
    const score = { ...ALL_SCORES[0], expectedNotes: [
      { ...base, id: 'right-0', hand: 'right' as const, startBeat: 0 },
      { ...base, id: 'left-0', hand: 'left' as const, startBeat: 0 },
      { ...base, id: 'right-1', hand: 'right' as const, startBeat: 1 },
      { ...base, id: 'left-2', hand: 'left' as const, startBeat: 2 },
    ] };
    const notes = [0, 1, 2, 3].map(() => document.createElementNS('http://www.w3.org/2000/svg', 'g'));
    const view = render(<SheetMusicViewer score={score} step={0} loop={[1, 1]} currentBeat={0} demoPlaying />);
    await waitFor(() => expect(osmdInstances.length).toBeGreaterThan(0));
    const cursor = osmdInstances.at(-1)!.cursor;
    const note = (element: SVGElement, realValue: number) => ({ getSVGGElement: () => element, sourceNote: { Length: { RealValue: realValue } } });
    cursor.GNotesUnderCursor = vi.fn(() => [note(notes[0], 0.25), note(notes[1], 0.5)]);
    view.rerender(<SheetMusicViewer score={score} step={1} loop={[1, 1]} currentBeat={0} demoPlaying />);
    await waitFor(() => expect(notes[0].classList.contains('osmd-note-active')).toBe(true));
    expect(notes[1].classList.contains('osmd-note-active')).toBe(true);
    cursor.GNotesUnderCursor = vi.fn(() => [note(notes[2], 0.25)]);
    view.rerender(<SheetMusicViewer score={score} step={0} loop={[1, 1]} currentBeat={1} demoPlaying />);
    await waitFor(() => expect(notes[2].classList.contains('osmd-note-active')).toBe(true));
    expect(notes[0].classList.contains('osmd-note-active')).toBe(false);
    expect(notes[1].classList.contains('osmd-note-active')).toBe(true);
    cursor.GNotesUnderCursor = vi.fn(() => [note(notes[3], 0.5)]);
    view.rerender(<SheetMusicViewer score={score} step={0} loop={[1, 1]} currentBeat={2} demoPlaying />);
    await waitFor(() => expect(notes[3].classList.contains('osmd-note-active')).toBe(true));
    expect(notes[1].classList.contains('osmd-note-active')).toBe(false);
  });

  it('does not render the upcoming notes panel, including during the demo', () => {
    localStorage.clear();
    const score = ALL_SCORES[0];
    const active = score.expectedNotes.slice(0, 2);
    render(<SheetMusicViewer score={score} step={0} loop={[1, 1]} currentExpected={active} isDemoPlaying />);
    expect(document.querySelector('.sheet-notes-panel')).toBeNull();
    expect(screen.queryByText('Próximas notas')).toBeNull();
  });
});

describe('Piano Return Studio', () => {
  it('manually toggles completion for the active lesson and persists it', async () => {
    localStorage.clear();
    render(<App />);
    const scoreId = localStorage.getItem('piano-active-score-id');
    expect(scoreId).toBeTruthy();

    const toggle = screen.getByRole('button', { name: 'Marcar como hecha' });
    fireEvent.click(toggle);
    const completed = screen.getByRole('button', { name: 'Lección hecha ✓' });
    expect(completed.getAttribute('aria-pressed')).toBe('true');
    await waitFor(() => expect(JSON.parse(localStorage.getItem('piano-progress') ?? '{}').completedScoreIds).toContain(scoreId));

    fireEvent.click(completed);
    expect(screen.getByRole('button', { name: 'Marcar como hecha' }).getAttribute('aria-pressed')).toBe('false');
    await waitFor(() => expect(JSON.parse(localStorage.getItem('piano-progress') ?? '{}').completedScoreIds).not.toContain(scoreId));
  });

  it('keeps the header compact and toggles the studio status details', () => {
    localStorage.clear();
    render(<App />);
    const toggle = screen.getByRole('button', { name: 'Estado del estudio' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByRole('navigation', { name: 'Navegación principal' })).toBeTruthy();
    expect(screen.queryByText('Piano Return Studio')).toBeNull();

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Piano Return Studio')).toBeTruthy();
    expect(screen.getByText(/Intermedio/)).toBeTruthy();
    expect(screen.getByText(/partituras/)).toBeTruthy();
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('Piano Return Studio')).toBeNull();
  });

  it('shows the app version in the header', () => {
    localStorage.clear();
    render(<App />);
    const versionBadge = screen.getByLabelText(`Versión ${APP_VERSION}`);
    expect(versionBadge.textContent).toBe('v1.8');
    expect(versionBadge.closest('header')).toBeTruthy();
  });

  it('adjusts piano speed and displayed BPM in the main and Solo partitura bars', () => {
    localStorage.clear();
    render(<App />);

    const speedGroup = screen.getByRole('group', { name: 'Velocidad del piano' });
    const readout = () => within(speedGroup).getByRole('button', { name: 'Restablecer velocidad' }).textContent;
    expect(readout()).toBe('100% · 136 BPM');
    fireEvent.click(within(speedGroup).getByRole('button', { name: 'Reducir velocidad' }));
    expect(readout()).toBe('95% · 129 BPM');
    fireEvent.click(within(speedGroup).getByRole('button', { name: 'Aumentar velocidad' }));
    expect(readout()).toBe('100% · 136 BPM');
    fireEvent.click(within(speedGroup).getByRole('button', { name: 'Reducir velocidad' }));
    fireEvent.click(within(speedGroup).getByRole('button', { name: 'Restablecer velocidad' }));
    expect(readout()).toBe('100% · 136 BPM');

    fireEvent.click(screen.getByRole('button', { name: 'Solo partitura' }));
    const practiceMode = screen.getByRole('group', { name: 'Modo de práctica' });
    expect(within(practiceMode).getByRole('button', { name: 'Espera' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(within(practiceMode).getByRole('button', { name: 'Tempo' }));
    expect(within(practiceMode).getByRole('button', { name: 'Tempo' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(within(practiceMode).getByRole('button', { name: 'Espera' }));
    expect(within(practiceMode).getByRole('button', { name: 'Espera' }).getAttribute('aria-pressed')).toBe('true');
    const focusSpeedGroup = screen.getByRole('group', { name: 'Velocidad del piano' });
    fireEvent.click(within(focusSpeedGroup).getByRole('button', { name: 'Reducir velocidad' }));
    expect(within(focusSpeedGroup).getByRole('button', { name: 'Restablecer velocidad' }).textContent).toBe('95% · 129 BPM');
  });
  it('starts practice and microphone listening from either one-tap button', async () => {
    localStorage.clear();
    const stopTrack = vi.fn();
    vi.stubGlobal('navigator', { ...navigator, mediaDevices: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop: stopTrack }] }) } });
    vi.stubGlobal('AudioContext', class { state = 'running'; createAnalyser() { return { fftSize: 2048, getFloatTimeDomainData() {} }; } createMediaStreamSource() { return { connect() {} }; } close() {} });
    render(<App />);

    const listenButton = screen.getByRole('button', { name: 'Tocar y escuchar' });
    fireEvent.click(listenButton);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Escuchando…' }).getAttribute('aria-pressed')).toBe('true'));
    expect(screen.getByRole('button', { name: 'Evaluar toma' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Solo partitura' }));
    const focusListenButton = screen.getByRole('button', { name: 'Escuchando…' });
    expect(focusListenButton.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(focusListenButton);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Practicar' })).toBeTruthy());
    vi.unstubAllGlobals();
  });
  it('makes hand selection immediately accessible in the controls and Solo partitura', () => {
    localStorage.clear();
    render(<App />);

    const controls = screen.getByRole('region', { name: 'Controles del estudio' });
    const mainHandGroup = within(controls).getByRole('group', { name: 'Selección de manos' });
    expect(within(mainHandGroup).getByRole('button', { name: 'Ambas manos' }).getAttribute('aria-pressed')).toBe('true');
    for (const label of ['Solo mano derecha', 'Solo mano izquierda', 'Ambas manos']) {
      const button = within(mainHandGroup).getByRole('button', { name: label });
      fireEvent.click(button);
      expect(button.getAttribute('aria-pressed')).toBe('true');
      for (const other of within(mainHandGroup).getAllByRole('button')) {
        if (other !== button) expect(other.getAttribute('aria-pressed')).toBe('false');
      }
    }

    fireEvent.click(screen.getByRole('button', { name: 'Solo partitura' }));
    const focusGroup = screen.getByRole('group', { name: 'Selección de manos' });
    const leftHand = within(focusGroup).getByRole('button', { name: 'Solo mano izquierda' });
    fireEvent.click(leftHand);
    expect(leftHand.getAttribute('aria-pressed')).toBe('true');
    expect(within(focusGroup).getByRole('button', { name: 'Ambas manos' }).getAttribute('aria-pressed')).toBe('false');
  });
  it('zooms the sheet music, persists percentages, and clamps at both limits', async () => {
    localStorage.clear();
    render(<App />);
    expect(screen.getByRole('button', { name: 'Restablecer zoom' }).textContent).toBe('100%');
    await waitFor(() => expect(osmdInstances.length).toBeGreaterThan(0));

    fireEvent.click(screen.getByRole('button', { name: 'Ampliar partitura' }));
    expect(screen.getByRole('button', { name: 'Restablecer zoom' }).textContent).toBe('110%');
    expect(osmdInstances.at(-1)?.Zoom).toBe(1.1);
    expect(localStorage.getItem('piano-sheet-zoom')).toBe('1.1');
    fireEvent.click(screen.getByRole('button', { name: 'Restablecer zoom' }));
    expect(screen.getByRole('button', { name: 'Restablecer zoom' }).textContent).toBe('100%');
    expect(localStorage.getItem('piano-sheet-zoom')).toBe('1');
    expect(osmdInstances.at(-1)?.Zoom).toBe(1);

    const reduce = screen.getByRole('button', { name: 'Reducir partitura' });
    for (let index = 0; index < 5; index++) fireEvent.click(reduce);
    expect(screen.getByRole('button', { name: 'Restablecer zoom' }).textContent).toBe('60%');
    expect(localStorage.getItem('piano-sheet-zoom')).toBe('0.6');
    expect(osmdInstances.at(-1)?.Zoom).toBe(0.6);
    expect(reduce.hasAttribute('disabled')).toBe(true);

    const enlarge = screen.getByRole('button', { name: 'Ampliar partitura' });
    for (let index = 0; index < 10; index++) fireEvent.click(enlarge);
    expect(screen.getByRole('button', { name: 'Restablecer zoom' }).textContent).toBe('160%');
    expect(localStorage.getItem('piano-sheet-zoom')).toBe('1.6');
    expect(osmdInstances.at(-1)?.Zoom).toBe(1.6);
    expect(enlarge.hasAttribute('disabled')).toBe(true);
  });
  it('toggles Solo partitura, hides and restores studio chrome, and persists the setting', async () => {
    localStorage.clear();
    render(<App />);
    expect(screen.getByRole('navigation', { name: 'Navegación principal' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Controles del estudio' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Solo partitura' }));
    expect(screen.queryByRole('navigation', { name: 'Navegación principal' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Controles del estudio' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Mostrar cabecera' }).getAttribute('aria-pressed')).toBe('true');
    await waitFor(() => expect(localStorage.getItem('piano-focus-mode')).toBe('true'));

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar cabecera' }));
    expect(screen.getByRole('navigation', { name: 'Navegación principal' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Controles del estudio' })).toBeTruthy();
    await waitFor(() => expect(localStorage.getItem('piano-focus-mode')).toBe('false'));
  });

  it('keeps the practice keyboard docked and collapsed by default, with working collapse controls', () => {
    localStorage.clear();
    render(<App />);
    expect(screen.getByRole('button', { name: 'Fijado' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Mostrar piano' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar piano' }));
    expect(screen.getByRole('button', { name: 'Plegar piano' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Plegar piano' }));
    expect(screen.getByRole('button', { name: 'Mostrar piano' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Fijado' }));
    expect(screen.getByRole('button', { name: 'Fijar abajo' }).getAttribute('aria-pressed')).toBe('false');
    expect(localStorage.getItem('piano-docked-keyboard')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'Fijar abajo' }));
    expect(localStorage.getItem('piano-docked-keyboard')).toBe('true');
  });

  it('renders the four guided lesson steps', () => {
    render(<LessonStepper hasHeardDemo={false} hasPracticedWait={false} hasPassedTempo={false} hasDiagnosis={false} micActive={false} hand="both" onPlayDemo={vi.fn()} onStartWait={vi.fn()} onStartTempo={vi.fn()} onOpenTeacher={vi.fn()} onSetRightHand={vi.fn()} />);
    for (const label of ['1. Escuchar Demo', '2. Aprender en Espera', '3. Fluidez a Tempo', '4. Revisar con Profesor']) expect(screen.getByText(label)).toBeTruthy();
  });

  it('offers the welcome banner two clean starting paths', () => {
    localStorage.clear();
    render(<App />);
    expect(screen.getByText('¡Bienvenido de vuelta al piano! Elegí cómo arrancar tu primera sesión:')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Empezar por Curso 1/ }));
    expect(screen.queryByText('¡Bienvenido de vuelta al piano! Elegí cómo arrancar tu primera sesión:')).toBeNull();
    expect(screen.getAllByRole('heading', { name: /Lección 1\.1/ }).length).toBeGreaterThan(0);
    expect(localStorage.getItem('piano-welcome-dismissed')).toBe('true');
  });
  it('restores the saved active lesson from localStorage on mount', () => {
    localStorage.clear();
    localStorage.setItem('piano-active-score-id', 'c1-arpeggios-dm');
    render(<App />);
    expect(screen.getAllByRole('heading', { name: /Lección 1\.2 — Arpegios Suaves y Coordinación/ }).length).toBeGreaterThan(0);
    localStorage.removeItem('piano-active-score-id');
  });

  it('renders three tabs, intermediate opening score, lesson brief, and demo control', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Estado del estudio' }));
    expect(screen.getByText('Piano Return Studio')).toBeTruthy();
    const navigation = screen.getByRole('navigation', { name: 'Navegación principal' });
    for (const label of [/^Practicar$/, /^Cursos$/, /^Gimnasio$/]) {
      expect(within(navigation).getByRole('button', { name: label })).toBeTruthy();
    }
    expect(screen.getAllByText(/El Corsario en 6\/8/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Guía rápida de esta lección/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Profesor IA/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Escuchar Demo' })).toBeTruthy();
  });

  it('shows the visual course roadmap and per-course lesson progress', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /^Cursos$/i }));
    expect(screen.getByRole('heading', { name: 'Mapa de tu ruta' })).toBeTruthy();
    expect(screen.getAllByText(/0\/4 lecciones/).length).toBeGreaterThanOrEqual(4);
    expect(screen.getAllByRole('progressbar').length).toBeGreaterThanOrEqual(5);
  });

  it('toggles lesson completion directly from the course syllabus', async () => {
    localStorage.clear();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /^Cursos$/i }));
    fireEvent.click(screen.getAllByRole('button', { name: /Abrir curso/i })[1]);

    const toggle = screen.getByRole('button', { name: /Marcar hecha: Lección 2\.1/ });
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: /Marcar como no hecha: Lección 2\.1/ }).getAttribute('aria-pressed')).toBe('true');
    await waitFor(() => expect(JSON.parse(localStorage.getItem('piano-progress') ?? '{}').completedScoreIds).toContain('c2-corsair-main'));
  });

  it('shows estimated mastery time in Practicar and a Cursos syllabus', () => {
    localStorage.clear();
    render(<App />);
    expect(screen.getByTitle('Tiempo estimado para dominarla').textContent).toContain('~2.5–3 h (4–5 días)');
    fireEvent.click(screen.getByRole('button', { name: /^Cursos$/i }));
    fireEvent.click(screen.getAllByRole('button', { name: /Abrir curso/i })[1]);
    expect(screen.getAllByTitle('Tiempo estimado para dominarla').length).toBeGreaterThan(0);
    expect(screen.getAllByText('~2.5–3 h (4–5 días)').length).toBeGreaterThan(0);
  });

  it('opens the course catalog and syllabus, then starts a lesson in the studio', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /^Cursos$/i }));
    for (const title of ['Retorno Intermedio Acelerado', 'Cine Épico y Bandas Sonoras', 'Repertorio Clásico (Bach, Beethoven, Chopin)', 'Técnica Avanzada y Virtuosismo (Más Allá)']) {
      expect(screen.getByText(title)).toBeTruthy();
    }
    fireEvent.click(screen.getAllByRole('button', { name: /Abrir curso/i })[1]);
    for (const title of [/El Corsario en 6\/8/, /Tormenta en Alta Mar/, /Balada Cinematográfica/, /Finale Sinfónico/]) expect(screen.getAllByText(title).length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole('button', { name: /Practicar/i })[0]);
    expect(screen.getAllByRole('heading', { name: /El Corsario en 6\/8/ }).length).toBeGreaterThan(0);
  });

  it('generates an adaptive lesson from Courses and opens it in Practicar', () => {
    localStorage.clear();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /^Cursos$/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Generar nueva lección a mi nivel' }));
    expect(screen.getAllByRole('heading', { name: /Estudio a Medida #1/ }).length).toBeGreaterThan(0);
    expect(screen.getByText('Entrenamiento Infinito')).toBeTruthy();
  });

  it('persists generated lessons and guides, then deletes the active lesson from Practicar', async () => {
    localStorage.clear();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /^Cursos$/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Generar nueva lección a mi nivel' }));

    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem('piano-custom-scores') ?? '[]')).toHaveLength(1);
      expect(Object.keys(JSON.parse(localStorage.getItem('piano-generated-guides') ?? '{}'))).toHaveLength(1);
    });
    const generated = JSON.parse(localStorage.getItem('piano-custom-scores') ?? '[]')[0] as { id: string };
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar lección' }));

    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem('piano-custom-scores') ?? '[]')).toHaveLength(0);
      expect(JSON.parse(localStorage.getItem('piano-generated-guides') ?? '{}')).toEqual({});
    });
    expect(localStorage.getItem('piano-active-score-id')).not.toBe(generated.id);
    expect(localStorage.getItem('piano-active-score-id')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Eliminar lección' })).toBeNull();
  });

  it('deletes a generated lesson from Courses without selecting it', async () => {
    localStorage.clear();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /^Cursos$/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Generar nueva lección a mi nivel' }));
    await waitFor(() => expect(JSON.parse(localStorage.getItem('piano-custom-scores') ?? '[]')).toHaveLength(1));
    const generated = JSON.parse(localStorage.getItem('piano-custom-scores') ?? '[]')[0] as { id: string; title: string };

    fireEvent.click(screen.getByRole('button', { name: /^Cursos$/i }));
    expect(screen.getAllByText(generated.title)).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: `Eliminar ${generated.title}` }));
    await waitFor(() => expect(JSON.parse(localStorage.getItem('piano-custom-scores') ?? '[]')).toHaveLength(0));
    expect(screen.queryByText(generated.title)).toBeNull();
    expect(localStorage.getItem('piano-active-score-id')).not.toBe(generated.id);
  });

  it('opens the Gym and its sight-reading and chord controls', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /^Gimnasio$/ }));
    expect(screen.getByRole('button', { name: /Lectura Relámpago/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Acordes e Inversiones/ })).toBeTruthy();
  });

  it('persists the note-name toggle and shows labels above Gym staff notes', () => {
    localStorage.clear();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Ajustes/ }));
    const practiceToggle = within(screen.getByRole('region', { name: 'Partitura' })).getByRole('button', { name: 'Nombres en notas' });
    expect(practiceToggle.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(practiceToggle);
    expect(localStorage.getItem('piano-show-note-names')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /^Gimnasio$/ }));
    const gymToggle = within(screen.getAllByRole('main')[1]).getByRole('button', { name: 'Nombres en notas' });
    expect(gymToggle.getAttribute('aria-pressed')).toBe('true');
    expect(document.querySelector('.gym-note-name')).toBeTruthy();
    fireEvent.click(gymToggle);
    expect(document.querySelector('.gym-note-name')).toBeNull();
  });

  it('restores note-name visibility from localStorage', () => {
    localStorage.setItem('piano-show-note-names', 'true');
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Ajustes/ }));
    expect(within(screen.getByRole('region', { name: 'Partitura' })).getByRole('button', { name: 'Nombres en notas' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('evaluates a Wait Mode take and renders the teacher diagnosis', async () => {
    render(<App />);
    fireEvent.click(within(screen.getByRole('region', { name: 'Controles del estudio' })).getByRole('button', { name: 'Practicar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Evaluar toma' }));
    await waitFor(() => expect(screen.getByRole('dialog', { name: 'Profesor IA' })).toBeTruthy());
    expect(screen.getByRole('button', { name: '✕ Cerrar' })).toBeTruthy();
    expect(screen.getByText(/Tu precisión fue/)).toBeTruthy();
    expect(screen.getByText(/Vamos a reconstruir la fluidez|Buen avance/)).toBeTruthy();
  });
});
