import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, FileUp, Play, Sparkles, Trash2 } from 'lucide-react';
import type { ChangeEvent } from 'react';
import type { PracticeMode, ScoreData, StudentProgress } from '../types/music';
import type { GeneratedLessonStyle } from '../curriculum/lessonGenerator';
import { ALL_SCORES, COURSES, type PianoCourse } from '../curriculum/curriculumData';
import { getEstimatedPracticeTime } from '../curriculum/curriculum';
import { buildDailyWorkout, getLessonGuide } from '../curriculum/lessonGuides';
import { importMidiFile, importMusicXml } from '../curriculum/scoreImporter';

export interface CurriculumViewProps {
  progress: StudentProgress;
  scores: ScoreData[];
  onSelect: (score: ScoreData, opts?: { mode?: PracticeMode; tempo?: number }) => void;
  onImport: (score: ScoreData) => void;
  onError: (message: string) => void;
  onGenerateLesson: (style: GeneratedLessonStyle) => void;
  onDeleteGenerated?: (scoreId: string) => void;
  onToggleCompleted?: (scoreId: string) => void;
}

const accents = {
  sky: 'bg-sky-50 text-sky-800',
  amber: 'bg-amber-50 text-amber-800',
  violet: 'bg-violet-50 text-violet-800',
  emerald: 'bg-emerald-50 text-emerald-800',
};

export default function CurriculumView({ progress, scores, onSelect, onImport, onError, onGenerateLesson, onDeleteGenerated, onToggleCompleted }: CurriculumViewProps) {
  const [selectedStyle, setSelectedStyle] = useState<GeneratedLessonStyle>('auto');
  const picker = useRef<HTMLInputElement>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const workout = buildDailyWorkout(progress, scores.length ? scores : ALL_SCORES);
  const catalogScores = scores.length ? scores : ALL_SCORES;
  const selectedCourse = COURSES.find((course) => course.id === selectedCourseId);

  function findScore(id: string) {
    return catalogScores.find((score) => score.id === id) ?? ALL_SCORES.find((score) => score.id === id);
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const score = /\.mid(i)?$/i.test(file.name)
        ? importMidiFile(await file.arrayBuffer(), file.name)
        : importMusicXml(await file.text(), file.name);
      onImport(score);
    } catch (error) {
      onError(error instanceof Error ? error.message : 'No se pudo importar la partitura.');
    }
    event.target.value = '';
  }

  function courseProgress(course: PianoCourse) {
    return course.scoreIds.filter((id) => progress.completedScoreIds.includes(id)).length;
  }


  function progressBar(count: number) {
    return <div className="mt-5"><div className="mb-2 flex justify-between text-xs text-slate-600"><span>{count}/4 lecciones completadas</span><span>{Math.round(count / 4 * 100)}%</span></div><div role="progressbar" aria-label="Progreso del curso" aria-valuemin={0} aria-valuemax={4} aria-valuenow={count} className="h-2 overflow-hidden rounded-full bg-[#e8decb]"><div className="h-full rounded-full bg-amber-600" style={{ width: `${count / 4 * 100}%` }} /></div></div>;
  }

  function DailyClass() {
    return <section className="rounded-2xl border border-[#e2d5c1] bg-[#fffdf9] p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><span className="text-xs font-bold uppercase tracking-widest text-amber-800"><Sparkles className="mr-1 inline" size={14}/> Clase personalizada</span><h2 className="mt-1 text-2xl font-black">Tu Clase de Hoy (15 min)</h2><p className="mt-1 text-sm text-slate-600">{workout.headline}</p></div><span className="rounded-xl bg-[#efe7da] p-3 text-center"><Clock3 className="mx-auto text-amber-700"/><strong className="block">15 min</strong></span></div>
      <div className="mt-3 flex flex-wrap gap-2">{workout.blocks.map((block, index) => {
        const score = findScore(block.scoreId);
        return <button key={block.phase} disabled={!score} onClick={() => score && onSelect(score, { mode: block.recommendedMode, tempo: block.recommendedTempoPercent })} className="rounded-full border border-[#e2d5c1] bg-[#efe7da] px-4 py-2 text-sm text-slate-800 transition hover:bg-[#e8decb] disabled:opacity-40"><span className="text-amber-800">{index + 1}.</span> {block.title} →</button>;
      })}</div>
    </section>;
  }

  function ImportSection() {
    return <section className="rounded-3xl border border-dashed border-[#e2d5c1] bg-[#fffdf9] p-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-2xl font-bold">Mis Partituras Importadas</h2><p className="mt-2 text-slate-600">Añade MusicXML o MIDI y practica tu propio repertorio.</p><p className="mt-2 text-xs text-slate-500">Formatos admitidos: .musicxml, .xml, .mid</p></div><button onClick={() => picker.current?.click()} className="rounded-xl bg-amber-600 px-5 py-3 font-bold text-white"><FileUp className="mr-2 inline" size={18}/>Elegir archivo</button><input ref={picker} className="hidden" type="file" accept=".musicxml,.xml,.mid,.midi" onChange={handleFile}/></div></section>;
  }

  function Catalog() {
    const generated = scores.filter((score) => score.moduleId === 'generated');
    const nextCourse = COURSES.find((course) => course.scoreIds.some((id) => !progress.completedScoreIds.includes(id))) ?? COURSES[COURSES.length - 1];
    const nextLesson = nextCourse?.scoreIds.map(findScore).find((score) => score && !progress.completedScoreIds.includes(score.id)) ?? nextCourse?.scoreIds.map(findScore).find(Boolean);
    const styles: { label: string; value: GeneratedLessonStyle }[] = [{ label: 'Automático', value: 'auto' }, { label: '6/8 Épico', value: 'epic_6_8' }, { label: 'Arpegios', value: 'arpeggios' }, { label: 'Pedal', value: 'pedal_voicing' }, { label: 'Octavas', value: 'octaves_agility' }, { label: 'Síncopas', value: 'polyrhythm_syncopation' }];
    return <><div className="curriculum-top-grid"><section className="curriculum-intro"><p className="text-xs font-bold uppercase tracking-[.25em] text-amber-800">Conservatorio Piano Return</p><h1 className="mt-2 text-3xl font-black md:text-4xl">Aprende. Interpreta. Avanza.</h1><p className="mt-2 text-slate-600">Cursos estructurados desde nivel intermedio hasta virtuoso.</p><div className="mt-4"><div className="mb-2 flex justify-between text-sm font-semibold text-slate-700"><span>{progress.completedScoreIds.filter((id) => COURSES.some((course) => course.scoreIds.includes(id))).length}/{COURSES.reduce((total, course) => total + course.scoreIds.length, 0)} lecciones completadas</span><span>{Math.round(progress.completedScoreIds.filter((id) => COURSES.some((course) => course.scoreIds.includes(id))).length / COURSES.reduce((total, course) => total + course.scoreIds.length, 0) * 100)}%</span></div><div role="progressbar" aria-label="Progreso general de cursos" aria-valuemin={0} aria-valuemax={COURSES.reduce((total, course) => total + course.scoreIds.length, 0)} aria-valuenow={progress.completedScoreIds.filter((id) => COURSES.some((course) => course.scoreIds.includes(id))).length} className="h-2 overflow-hidden rounded-full bg-[#e8decb]"><div className="h-full rounded-full bg-sky-700" style={{ width: `${Math.round(progress.completedScoreIds.filter((id) => COURSES.some((course) => course.scoreIds.includes(id))).length / COURSES.reduce((total, course) => total + course.scoreIds.length, 0) * 100)}%` }} /></div></div><p className="mt-4 text-sm text-slate-700">{nextLesson ? `Tu siguiente paso: Curso ${nextCourse?.order} · ${nextLesson.title}` : 'Ya completaste todos los cursos.'}</p>{nextLesson && <button onClick={() => onSelect(nextLesson)} className="mt-3 rounded-xl bg-sky-700 px-5 py-3 font-bold text-white">▶ Continuar mi siguiente lección</button>}</section><DailyClass/></div><section aria-label="Tu Ruta de Regreso al Piano" className="curriculum-hero rounded-3xl border border-[#e2d5c1] bg-[#fffdf9] p-6 shadow-sm"><div className="roadmap"><h2>Mapa de tu ruta</h2><div className="roadmap-track">{COURSES.map((course) => { const count = courseProgress(course); const state = count === course.scoreIds.length ? 'complete' : course.id === nextCourse?.id ? 'active' : 'upcoming'; return <div key={course.id} className={`roadmap-stage ${state}`}><span className="roadmap-node">{state === 'complete' ? '✓' : course.order}</span><b>Etapa {course.order}</b><small>{course.levelBadge}</small><small>{count}/{course.scoreIds.length} lecciones</small></div>; })}</div></div></section><section className="training-banner rounded-2xl border border-[#e2d5c1] p-5"><div className="training-heading"><span className="training-mark" aria-hidden="true"><Sparkles size={19}/></span><div><h2 className="text-2xl font-black">Entrenamiento Infinito del Profesor</h2><p className="mt-2 text-sm text-slate-600">Cuando termines tus cursos (o cuando quieras un reto nuevo), el profesor compone una partitura nueva de 8–12 compases adaptada a tu nivel y a tu habilidad más floja.</p></div></div><div className="training-actions"><div className="mt-4 flex flex-wrap gap-2">{styles.map(({label, value}) => <button key={value} aria-pressed={selectedStyle === value} onClick={() => setSelectedStyle(value)} className={`rounded-full px-3 py-2 text-sm ${selectedStyle === value ? 'bg-sky-700 text-white' : 'bg-[#e8decb] text-slate-800'}`}>{label}</button>)}</div><button onClick={() => onGenerateLesson(selectedStyle)} className="mt-4 rounded-xl bg-sky-700 px-5 py-3 font-bold text-white">Generar nueva lección a mi nivel</button></div>{generated.length > 0 && <ul className="mt-5 space-y-3">{generated.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#e8decb] p-4"><div><b>{item.title}</b><p className="text-sm text-slate-600">Dificultad {item.difficulty}/5 · {item.keySignature} · {item.tempoBpm} BPM · Mejor puntuación: {progress.scoreBestResults[item.id] ?? 0}%</p><span title="Tiempo estimado para dominarla" className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800"><Clock3 size={14}/>{getEstimatedPracticeTime(item)}</span></div><div className="flex gap-2"><button onClick={() => onSelect(item)} className="rounded-xl bg-sky-700 px-4 py-2 font-bold text-white">Practicar</button><button type="button" aria-label={`Eliminar ${item.title}`} onClick={(event) => { event.stopPropagation(); onDeleteGenerated?.(item.id); }} className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 font-bold text-rose-800 hover:bg-rose-100"><Trash2 className="inline" size={16}/><span className="sr-only">Eliminar</span></button></div></li>)}</ul>}</section><section><div className="mb-5"><p className="text-xs font-bold uppercase tracking-[.2em] text-sky-700">Tu recorrido del intermedio al virtuosismo</p><h2 className="mt-1 text-3xl font-black">Catálogo de Cursos</h2></div><div className="grid grid-cols-1 gap-5 md:grid-cols-2">{COURSES.map((course) => {
      const done = courseProgress(course);
      const stageLabels = ['Etapa 1 · Semanas 1–2', 'Etapa 2 · Semanas 2–3', 'Etapa 3 · Semanas 3–4', 'Etapa 4 · Mes 2+ (Más allá)'];
      const recommended = course.id === nextCourse?.id;
      return <article key={course.id} className={`course-card course-card-${course.order} rounded-3xl border border-[#e2d5c1] bg-[#fffdf9] p-6 shadow-sm`}><div className="course-art" aria-hidden="true"><span>♫</span><small>ETAPA {course.order}</small></div><div className="flex items-center justify-between"><span className={`rounded-full px-3 py-1 text-xs font-black ${accents[course.accent]}`}>CURSO {course.order}</span><span className="text-xs text-slate-600">{course.estimatedHours}</span></div><div className="mt-3 flex flex-wrap gap-2"><span className="rounded-full bg-[#e8decb] px-3 py-1 text-xs font-semibold text-slate-800">{stageLabels[course.order - 1]}</span>{recommended && <span className="rounded-full bg-sky-700 px-3 py-1 text-xs font-bold text-white">Siguiente en tu ruta</span>}</div><p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-600">{course.levelBadge}</p><h3 className="mt-1 text-2xl font-black text-slate-900">{course.title}</h3><p className="mt-1 font-medium text-sky-800">{course.subtitle}</p><p className="mt-3 min-h-12 text-sm leading-6 text-slate-600">{course.description}</p>{progressBar(done)}<div className="mt-5 flex gap-3"><button onClick={() => setSelectedCourseId(course.id)} className="flex-1 rounded-xl bg-amber-600 px-4 py-3 font-bold text-white hover:bg-amber-700">Abrir curso → <ArrowRight className="ml-1 inline" size={17}/></button></div></article>;
    })}</div></section><ImportSection/></>;
  }

  function Syllabus({ course }: { course: PianoCourse }) {
    const done = courseProgress(course);
    const lessons = course.scoreIds.map(findScore).filter((score): score is ScoreData => Boolean(score));
    return <><button onClick={() => setSelectedCourseId(null)} className="rounded-xl border border-[#e2d5c1] bg-[#fffdf9] px-4 py-3 font-semibold text-slate-800 hover:bg-[#efe7da]"><ArrowLeft className="mr-2 inline" size={17}/>Volver a Cursos</button><section className="rounded-3xl border border-[#e2d5c1] bg-[#fffdf9] p-6 shadow-sm md:p-8"><div className="flex flex-wrap items-start justify-between gap-4"><div><span className={`rounded-full px-3 py-1 text-xs font-black ${accents[course.accent]}`}>CURSO {course.order} · {course.levelBadge}</span><h2 className="mt-4 text-3xl font-black">{course.title}</h2><p className="mt-2 max-w-3xl text-slate-600">{course.description}</p><ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2">{course.outcomes.map((outcome) => <li key={outcome} className="text-sm text-slate-700"><CheckCircle2 className="mr-1 inline text-emerald-700" size={15}/>{outcome}</li>)}</ul></div><span className="text-sm text-slate-600">{course.estimatedHours}</span></div>{progressBar(done)}</section><section><h2 className="mb-4 text-2xl font-black">Temario de Lecciones (1..4)</h2><ol className="space-y-4">{lessons.map((score, index) => {
      const complete = progress.completedScoreIds.includes(score.id);
      const best = progress.scoreBestResults[score.id] ?? 0;
      const guide = getLessonGuide(score);
      return <li key={score.id}><article className="grid gap-4 rounded-3xl border border-[#e2d5c1] bg-[#fffdf9] p-5 shadow-sm md:grid-cols-[auto_1fr_auto] md:items-center"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-xl font-black text-amber-800">{index + 1}</span><div><div className="flex flex-wrap items-center gap-2"><h3 className="text-xl font-bold text-slate-900">{score.title}</h3>{complete && <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs text-emerald-800"><CheckCircle2 className="mr-1 inline" size={14}/>Completada</span>}</div><p className="mt-1 text-sm text-slate-600">{score.keySignature} · {score.timeSignature.numerator}/{score.timeSignature.denominator} · {score.tempoBpm} BPM · {score.totalMeasures} compases · <span className="text-amber-700" aria-label={`${score.difficulty} de 5 estrellas`}>{'★'.repeat(score.difficulty)}{'☆'.repeat(5 - score.difficulty)}</span></p><p className="mt-2 text-sm text-sky-800">{guide.techniqueFocus}</p><p className="mt-1 text-xs text-slate-600">Mejor puntuación: {best}%</p><span title="Tiempo estimado para dominarla" className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800"><Clock3 size={14}/>{getEstimatedPracticeTime(score)}</span></div><div className="flex flex-wrap gap-2"><button type="button" aria-pressed={complete} aria-label={`${complete ? 'Marcar como no hecha' : 'Marcar hecha'}: ${score.title}`} onClick={() => onToggleCompleted?.(score.id)} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-sm font-semibold transition ${complete ? 'border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800' : 'border-emerald-700/40 bg-emerald-50/70 text-emerald-900 hover:border-emerald-700 hover:bg-emerald-100'}`}><CheckCircle2 size={15}/>{complete ? 'Hecha ✓' : 'Marcar hecha'}</button><button onClick={() => onSelect(score)} className="rounded-xl bg-amber-600 px-5 py-3 font-bold text-white hover:bg-amber-700"><Play className="mr-2 inline" size={16}/>Practicar</button></div></article></li>;
    })}</ol></section><ImportSection/></>;
  }

  return <main className="curriculum-page mx-auto max-w-7xl space-y-7 p-4 text-slate-900 md:p-8">{selectedCourse && <header><p className="text-xs font-bold uppercase tracking-[.25em] text-amber-800">Conservatorio Piano Return</p><h1 className="mt-2 text-3xl font-black md:text-4xl">Aprende. Interpreta. Avanza.</h1><p className="mt-2 text-slate-600">Cursos estructurados desde nivel intermedio hasta virtuoso.</p></header>}{selectedCourse ? <Syllabus course={selectedCourse}/> : <Catalog/>}</main>;
}
