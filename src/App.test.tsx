import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
vi.mock('./components/SheetMusicViewer', () => ({ default: () => <section aria-label="Partitura" /> }));
import App from './App';

describe('Piano Return Studio', () => {
  it('renders the four tabs, intermediate opening score, lesson brief, and demo control', () => {
    render(<App />);
    expect(screen.getByText('Piano Return Studio')).toBeTruthy();
    const navigation = screen.getByRole('navigation', { name: 'Navegación principal' });
    for (const label of [/^Estudio$/, /^Cursos$/, /^Gimnasio Infinito$/, /^Profesor IA$/]) {
      expect(within(navigation).getByRole('button', { name: label })).toBeTruthy();
    }
    expect(screen.getAllByText(/El Corsario en 6\/8/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Mini-clase del profesor').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Escuchar Demo' })).toBeTruthy();
  });

  it('opens the course catalog and syllabus, then starts a lesson in the studio', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /^Cursos$/i }));
    for (const title of ['Retorno Intermedio Acelerado', 'Cine Épico y Bandas Sonoras', 'Repertorio Clásico (Bach, Beethoven, Chopin)', 'Técnica Avanzada y Virtuosismo (Más Allá)']) {
      expect(screen.getByText(title)).toBeTruthy();
    }
    fireEvent.click(screen.getAllByRole('button', { name: /Explorar curso y lecciones/i })[1]);
    for (const title of [/El Corsario en 6\/8/, /Tormenta en Alta Mar/, /Balada Cinematográfica/, /Finale Sinfónico/]) expect(screen.getAllByText(title).length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole('button', { name: /Iniciar Lección/i })[0]);
    expect(screen.getAllByRole('heading', { name: /El Corsario en 6\/8/ }).length).toBeGreaterThan(0);
  });

  it('opens the Infinite Gym and its sight-reading and chord controls', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Gimnasio Infinito/ }));
    expect(screen.getByRole('button', { name: /Lectura Relámpago/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Acordes e Inversiones/ })).toBeTruthy();
  });

  it('evaluates a Wait Mode take and renders the teacher diagnosis', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar Práctica' }));
    fireEvent.click(screen.getByRole('button', { name: 'Finalizar y Evaluar' }));
    await waitFor(() => expect(screen.getByText(/Tu precisión fue/)).toBeTruthy());
    expect(screen.getByText(/Vamos a reconstruir la fluidez|Buen avance/)).toBeTruthy();
  });
});
