import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
vi.mock('./components/SheetMusicViewer', () => ({ default: () => <section aria-label="Partitura" /> }));
import App from './App';

describe('Piano Return Studio', () => {
  it('renders the studio navigation, lesson brief, and demo control', () => {
    render(<App />);
    expect(screen.getByText('Piano Return Studio')).toBeTruthy();
    for (const label of ['Estudio', 'Curso y Clase de Hoy', 'Gimnasio Infinito', 'Profesor IA']) {
      expect(screen.getByRole('button', { name: new RegExp(label) })).toBeTruthy();
    }
    expect(screen.getAllByText('Mini-clase del profesor').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Escuchar Demo' })).toBeTruthy();
  });

  it('opens the curriculum and loads its score into the studio', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Curso y Clase de Hoy/ }));
    expect(screen.getByText(/Tu Clase de Hoy/)).toBeTruthy();
    expect(screen.getByText('Estudio épico en 6/8')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: /Practicar/ }).find((button) => button.closest('article')?.textContent?.includes('Estudio épico en 6/8'))!);
    expect(screen.getAllByRole('heading', { name: 'Estudio épico en 6/8' }).length).toBeGreaterThan(0);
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
