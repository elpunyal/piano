import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
vi.mock('./components/SheetMusicViewer', () => ({ default: () => <section aria-label="Partitura" /> }));
import App from './App';
import LessonStepper from './components/LessonStepper';

describe('Piano Return Studio', () => {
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
    expect(screen.getAllByRole('heading', { name: /Lección 1\.2 — Arpegios Extendidos en Re y Sol Menor/ }).length).toBeGreaterThan(0);
    localStorage.removeItem('piano-active-score-id');
  });

  it('renders three tabs, intermediate opening score, lesson brief, and demo control', () => {
    render(<App />);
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

  it('opens the Gym and its sight-reading and chord controls', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /^Gimnasio$/ }));
    expect(screen.getByRole('button', { name: /Lectura Relámpago/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Acordes e Inversiones/ })).toBeTruthy();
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
