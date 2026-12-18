import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, FileUp, Play, Sparkles } from 'lucide-react';
import type { ChangeEvent } from 'react';
import type { PracticeMode, ScoreData, StudentProgress } from '../types/music';
import { ALL_SCORES, COURSES, type PianoCourse } from '../curriculum/curriculumData';
import { buildDailyWorkout, getLessonGuide } from '../curriculum/lessonGuides';
import { importMidiFile, importMusicXml } from '../curriculum/scoreImporter';

export interface CurriculumViewProps {
  progress: StudentProgress;
  scores: ScoreData[];
  onSelect: (score: ScoreData, opts?: { mode?: PracticeMode; tempo?: number }) => void;
  onImport: (score: ScoreData) => void;
  onError: (message: string) => void;
}

const accents = {
  sky: 'from-sky-400 to-cyan-300 shadow-sky-500/20',
  amber: 'from-amber-400 to-orange-300 shadow-amber-500/20',
  violet: 'from-violet-400 to-fuchsia-300 shadow-violet-500/20',
  emerald: 'from-emerald-400 to-teal-300 shadow-emerald-500/20',
};

export default function CurriculumView({ progress, scores, onSelect, onImport, onError }: CurriculumViewProps) {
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

  function nextLesson(course: PianoCourse) {
    return course.scoreIds.map(findScore).find((score) => score && !progress.completedScoreIds.includes(score.id));
  }

  function progressBar(course: PianoCourse, count: number) {
    return <div className="mt-5"><div className="mb-2 flex justify-between text-xs text-slate-400"><span>{count}/4 lecciones completadas</span><span>{Math.round(count / 4 * 100)}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-800"><div className={`h-full rounded-full bg-gradient-to-r ${accents[course.accent]}`} style={{ width: `${count / 4 * 100}%` }} /></div></div>;
  }

  function DailyClass() {
    return <section className="rounded-3xl border border-amber-200/20 bg-gradient-to-r from-indigo-950 via-slate-900 to-amber-950/50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><span className="text-xs font-bold uppercase tracking-widest text-amber-200"><Sparkles className="mr-1 inline" size={14}/> Clase personalizada</span><h2 className="mt-1 text-2xl font-black">Tu Clase de Hoy (15 min)</h2><p className="mt-1 text-sm text-slate-300">{workout.headline}</p></div><span className="rounded-xl bg-slate-950/50 p-3 text-center"><Clock3 className="mx-auto text-amber-300"/><strong className="block">15 min</strong></span></div>
      <div className="mt-4 grid gap-3 md:grid-cols-3">{workout.blocks.map((block, index) => {
        const score = findScore(block.scoreId);
        return <button key={block.phase} disabled={!score} onClick={() => score && onSelect(score, { mode: block.recommendedMode, tempo: block.recommendedTempoPercent })} className="rounded-2xl border border-white/10 bg-slate-950/55 p-4 text-left transition hover:bg-white/10 disabled:opacity-40"><span className="text-xs font-bold uppercase tracking-wider text-amber-200">Bloque {index + 1} · {block.minutes} min</span><strong className="mt-2 block">{block.title}</strong><span className="mt-1 block text-sm text-slate-400">{block.reason}</span><span className="mt-3 block text-xs text-sky-200">Empezar bloque →</span></button>;
      })}</div>
    </section>;
  }

  function ImportSection() {
    return <section className="rounded-3xl border border-dashed border-sky-300/40 bg-sky-950/20 p-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-2xl font-bold">Mis Partituras Importadas</h2><p className="mt-2 text-slate-400">Añade MusicXML o MIDI y practica tu propio repertorio.</p><p className="mt-2 text-xs text-slate-500">Formatos admitidos: .musicxml, .xml, .mid</p></div><button onClick={() => picker.current?.click()} className="rounded-xl bg-sky-300 px-5 py-3 font-bold text-slate-950"><FileUp className="mr-2 inline" size={18}/>Elegir archivo</button><input ref={picker} className="hidden" type="file" accept=".musicxml,.xml,.mid,.midi" onChange={handleFile}/></div></section>;
  }

  function Catalog() {
    return <><DailyClass/><section><div className="mb-5"><p className="text-xs font-bold uppercase tracking-[.2em] text-sky-300">Tu recorrido del intermedio al virtuosismo</p><h2 className="mt-1 text-3xl font-black">Catálogo de Cursos</h2></div><div className="grid grid-cols-1 gap-6 md:grid-cols-2">{COURSES.map((course) => {
      const done = courseProgress(course);
      const next = nextLesson(course);
      return <article key={course.id} className={`rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 to-slate-950 p-[1px] shadow-2xl ${accents[course.accent].split(' ').at(-1)}`}><div className="h-full rounded-[calc(1.5rem-1px)] bg-slate-900/95 p-6"><div className="flex items-center justify-between"><span className={`rounded-full bg-gradient-to-r ${accents[course.accent]} px-3 py-1 text-xs font-black text-slate-950`}>CURSO {course.order}</span><span className="text-xs text-slate-400">{course.estimatedHours}</span></div><p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">{course.levelBadge}</p><h3 className="mt-1 text-2xl font-black">{course.title}</h3><p className="mt-1 font-medium text-sky-200">{course.subtitle}</p><p className="mt-3 min-h-12 text-sm leading-6 text-slate-400">{course.description}</p><ul className="mt-4 space-y-2">{course.outcomes.map((outcome) => <li key={outcome} className="text-sm text-slate-300"><CheckCircle2 className="mr-2 inline text-emerald-300" size={16}/>{outcome}</li>)}</ul>{progressBar(course, done)}<div className="mt-5 flex flex-wrap gap-3"><button onClick={() => setSelectedCourseId(course.id)} className={`flex-1 rounded-xl bg-gradient-to-r ${accents[course.accent]} px-4 py-3 font-bold text-slate-950`}>Explorar curso y lecciones <ArrowRight className="ml-1 inline" size={17}/></button>{next && <button onClick={() => onSelect(next)} className="rounded-xl border border-white/15 px-4 py-3 font-semibold hover:bg-white/10">Continuar <Play className="ml-1 inline" size={15}/></button>}</div></div></article>;
    })}</div></section><ImportSection/></>;
  }

  function Syllabus({ course }: { course: PianoCourse }) {
    const done = courseProgress(course);
    const lessons = course.scoreIds.map(findScore).filter((score): score is ScoreData => Boolean(score));
    return <><button onClick={() => setSelectedCourseId(null)} className="rounded-xl border border-white/15 px-4 py-3 font-semibold hover:bg-white/10"><ArrowLeft className="mr-2 inline" size={17}/>Volver al catálogo de cursos</button><section className="rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 to-indigo-950 p-6 md:p-8"><div className="flex flex-wrap items-start justify-between gap-4"><div><span className={`rounded-full bg-gradient-to-r ${accents[course.accent]} px-3 py-1 text-xs font-black text-slate-950`}>CURSO {course.order} · {course.levelBadge}</span><h2 className="mt-4 text-3xl font-black">{course.title}</h2><p className="mt-2 max-w-3xl text-slate-300">{course.description}</p><ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2">{course.outcomes.map((outcome) => <li key={outcome} className="text-sm text-slate-300"><CheckCircle2 className="mr-1 inline text-emerald-300" size={15}/>{outcome}</li>)}</ul></div><span className="text-sm text-slate-400">{course.estimatedHours}</span></div>{progressBar(course, done)}</section><section><h2 className="mb-4 text-2xl font-black">Temario de Lecciones (1..4)</h2><ol className="space-y-4">{lessons.map((score, index) => {
      const complete = progress.completedScoreIds.includes(score.id);
      const best = progress.scoreBestResults[score.id] ?? 0;
      const guide = getLessonGuide(score);
      return <li key={score.id}><article className="grid gap-4 rounded-3xl border border-white/10 bg-slate-900/70 p-5 md:grid-cols-[auto_1fr_auto] md:items-center"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-xl font-black text-amber-200">{index + 1}</span><div><div className="flex flex-wrap items-center gap-2"><h3 className="text-xl font-bold">{score.title}</h3>{complete && <span className="rounded-full bg-emerald-400/15 px-3 py-1 text-xs text-emerald-300"><CheckCircle2 className="mr-1 inline" size={14}/>Completada</span>}</div><p className="mt-1 text-sm text-slate-400">{score.keySignature} · {score.timeSignature.numerator}/{score.timeSignature.denominator} · {score.tempoBpm} BPM · {score.totalMeasures} compases · <span className="text-amber-300" aria-label={`${score.difficulty} de 5 estrellas`}>{'★'.repeat(score.difficulty)}{'☆'.repeat(5 - score.difficulty)}</span></p><p className="mt-2 text-sm text-sky-200">{guide.techniqueFocus}</p><p className="mt-1 text-xs text-slate-400">Mejor puntuación: {best}%</p></div><button onClick={() => onSelect(score)} className="rounded-xl bg-amber-300 px-5 py-3 font-bold text-slate-950"><Play className="mr-2 inline" size={16}/>Iniciar Lección</button></article></li>;
    })}</ol></section><ImportSection/></>;
  }

  return <main className="mx-auto max-w-7xl space-y-7 p-4 text-slate-100 md:p-8"><header><p className="text-xs font-bold uppercase tracking-[.25em] text-amber-300">Conservatorio Piano Return</p><h1 className="mt-2 text-3xl font-black md:text-4xl">Aprende. Interpreta. Avanza.</h1><p className="mt-2 text-slate-400">Cursos estructurados desde nivel intermedio hasta virtuoso.</p></header>{selectedCourse ? <Syllabus course={selectedCourse}/> : <Catalog/>}</main>;
}
