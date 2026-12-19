import { useState } from 'react';
import { MessageCircle, Send, Sparkles } from 'lucide-react';
import type { PerformanceReport, StudentProgress, TeacherDiagnosis, TeacherChatMessage, ScoreData, SkillId } from '../types/music';

export interface TeacherPanelProps {
  progress: StudentProgress;
  report: PerformanceReport | null;
  diagnosis: TeacherDiagnosis | null;
  score: ScoreData | null;
  onApply: () => void;
  onChat: (message: string) => Promise<string>;
  onGenerateNext?: () => void;
}

const skills: { key: SkillId; label: string; short: string; color: string }[] = [
  { key: 'sight_reading', label: 'Lectura', short: 'LEC', color: '#f59e0b' },
  { key: 'rhythm', label: 'Ritmo', short: 'RIT', color: '#78716c' },
  { key: 'hand_independence', label: 'Independencia', short: 'IND', color: '#a8a29e' },
  { key: 'pedal_dynamics', label: 'Pedal', short: 'PED', color: '#d97706' },
  { key: 'velocity_agility', label: 'Agilidad', short: 'AGI', color: '#b45309' },
];
const quickQuestions = ['¿Cómo mejoro la mano izquierda?', '¿Cómo uso el pedal aquí?', '¿Qué digitación me recomendás?'];

function Radar({ values }: { values: number[] }) {
  const center = 130;
  const point = (index: number, scale: number) => {
    const angle = -Math.PI / 2 + index * (Math.PI * 2 / 5);
    return `${center + Math.cos(angle) * 90 * scale},${center + Math.sin(angle) * 90 * scale}`;
  };
  const polygon = (scale: number) => values.map((value, index) => point(index, scale * value / 100)).join(' ');
  return <svg viewBox="0 0 260 260" role="img" aria-label="Radar de habilidades" className="mx-auto w-full max-w-xs">
    {[0.25, 0.5, 0.75, 1].map((scale) => <polygon key={scale} points={skills.map((_, index) => point(index, scale)).join(' ')} fill="none" className="stroke-slate-300" strokeWidth="1"/>)}
    {skills.map((skill, index) => <g key={skill.key}><line x1={center} y1={center} x2={point(index, 1).split(',')[0]} y2={point(index, 1).split(',')[1]} className="stroke-slate-300"/><text x={center + Math.cos(-Math.PI / 2 + index * Math.PI * 2 / 5) * 112} y={center + Math.sin(-Math.PI / 2 + index * Math.PI * 2 / 5) * 112} className="fill-slate-700" fontSize="10" textAnchor="middle" dominantBaseline="middle">{skill.short}</text></g>)}
    <polygon points={polygon(1)} className="fill-sky-600/20 stroke-sky-700" strokeWidth="2.5"/>
  </svg>;
}

function ScoreRing({ value }: { value: number }) {
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  return <svg viewBox="0 0 120 120" role="img" aria-label={`Puntuación global ${Math.round(value)} por ciento`} className="h-32 w-32 -rotate-90"><circle cx="60" cy="60" r={radius} fill="none" stroke="#e7e5e4" strokeWidth="10"/><circle cx="60" cy="60" r={radius} fill="none" stroke="#d97706" strokeWidth="10" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - value / 100)}/><text x="60" y="60" textAnchor="middle" dominantBaseline="central" className="rotate-90 origin-center" fill="#1c1917" fontSize="25" fontWeight="800">{Math.round(value)}</text></svg>;
}

export default function TeacherPanel({ progress, report, diagnosis, onApply, onChat, score, onGenerateNext }: TeacherPanelProps) {
  const [message, setMessage] = useState('');
  const [history, setHistory] = useState<TeacherChatMessage[]>([]);
  const [sending, setSending] = useState(false);

  async function send(text: string) {
    if (!text.trim() || sending) return;
    setMessage('');
    setSending(true);
    setHistory((items) => [...items, { id: `${Date.now()}-user`, role: 'user', content: text, timestamp: Date.now() }]);
    try {
      const answer = await onChat(text);
      setHistory((items) => [...items, { id: `${Date.now()}-teacher`, role: 'assistant', content: answer, timestamp: Date.now() }]);
    } finally {
      setSending(false);
    }
  }
  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    void send(message);
  }
  const values = skills.map((skill) => progress.skills[skill.key]);
  const metrics = report ? [['Notas', report.pitchAccuracy, 'text-amber-700'], ['Ritmo', report.rhythmAccuracy, 'text-slate-700'], ['Pedal', report.pedalClarity, 'text-amber-800'], ['Dinámica', report.dynamicBalance, 'text-slate-600']] as const : [];

  return <main className="mx-auto max-w-6xl space-y-6 p-4 text-slate-900 md:p-8">
    <header className="rounded-3xl border border-[#e2d5c1] bg-[#fffdf9] p-6"><span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-bold text-amber-800">{progress.currentLevelLabel}</span><h1 className="mt-4 text-3xl font-black">Tu Profesor de Piano</h1><p className="mt-2 text-slate-600">{progress.activeGoal || 'Volver a tu nivel y superarlo'}</p></header>
    <section className="grid gap-5 lg:grid-cols-[1.1fr_.9fr]"><article className="rounded-3xl border border-[#e2d5c1] bg-[#fffdf9] p-5 md:p-7"><div className="flex items-center justify-between"><div><h2 className="text-xl font-bold">Tu perfil musical</h2><p className="text-sm text-slate-600">Habilidades que estás construyendo.</p></div><Sparkles className="text-amber-700"/></div><div className="mt-4 grid items-center gap-4 md:grid-cols-[1fr_1fr]"><Radar values={values}/><div className="space-y-4">{skills.map((skill) => <div key={skill.key}><div className="mb-1 flex justify-between text-sm"><span>{skill.label}</span><b>{progress.skills[skill.key]}%</b></div><div className="h-2 overflow-hidden rounded-full bg-[#efe7da]"><div className="h-full rounded-full" style={{ width: `${progress.skills[skill.key]}%`, background: skill.color }}/></div></div>)}</div></div></article>
      <article className="rounded-3xl border border-[#e2d5c1] bg-[#fffdf9] p-5 md:p-7"><h2 className="text-xl font-bold">Resumen de tu interpretación</h2>{report ? <><div className="mt-4 flex flex-wrap items-center gap-5"><ScoreRing value={report.overallScore}/><div><p className="text-xs uppercase tracking-widest text-slate-600">Puntuación global</p><p className="mt-2 text-2xl font-black">{report.overallScore >= 80 ? '¡Excelente trabajo!' : report.overallScore >= 60 ? 'Vas recuperando fluidez' : 'Cada intento suma'}</p></div></div><div className="mt-4 grid grid-cols-2 gap-3">{metrics.map(([label, value, color]) => <div key={label} className="rounded-xl bg-[#efe7da] p-3"><span className={`text-xs ${color}`}>{label}</span><strong className="mt-1 block text-xl">{Math.round(value)}%</strong></div>)}</div></> : <p className="mt-5 rounded-2xl bg-[#efe7da] p-5 text-slate-600">Completa una práctica para ver el análisis detallado de notas, ritmo, pedal y dinámica.</p>}</article></section>
    <section className="rounded-3xl border border-[#e2d5c1] bg-[#fffdf9] p-5 md:p-7"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-amber-700">Análisis quirúrgico</p><h2 className="mt-1 text-2xl font-bold">Tu próxima mejora</h2></div><div className="flex flex-wrap gap-2">{diagnosis && <button onClick={onApply} className="rounded-xl bg-amber-600 px-5 py-3 font-bold text-white hover:bg-amber-700">Aplicar recomendación del Profesor</button>}{onGenerateNext && <button onClick={onGenerateNext} className="rounded-xl border border-[#e2d5c1] bg-[#e8decb] px-5 py-3 font-bold text-slate-800">Generar lección a medida</button>}</div></div>{diagnosis ? <><h3 className="mt-5 text-lg font-bold">{diagnosis.headline}</h3><p className="mt-1 text-slate-600">{diagnosis.overallAssessment}</p>{diagnosis.strengths.length > 0 && <p className="mt-3 text-slate-700">Fortalezas: {diagnosis.strengths.join(' · ')}</p>}<div className="mt-5 grid gap-3 md:grid-cols-2">{diagnosis.issuesByMeasure.map((issue) => <article key={issue.measure} className="rounded-2xl border border-[#e2d5c1] bg-[#efe7da] p-5"><p className="text-xs font-bold uppercase tracking-widest text-amber-800">Compás {issue.measure}</p><p className="mt-3"><b className="text-slate-700">Qué pasó</b><br/>{issue.issue}</p><p className="mt-3"><b className="text-slate-700">Cómo corregirlo</b><br/>{issue.fix}</p><p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-slate-800"><b>Ejercicio sugerido</b><br/>{issue.drillSuggestion}</p></article>)}</div><p className="mt-4 text-slate-700">{diagnosis.encouragement}</p></> : <p className="mt-5 text-slate-600">Aún no hay diagnóstico. Tu profesor analizará cada compás después de una práctica.</p>}</section>
    <section className="rounded-3xl border border-[#e2d5c1] bg-[#fffdf9] p-5 md:p-7"><div className="flex items-center gap-3"><MessageCircle className="text-amber-700"/><div><h2 className="text-xl font-bold">Chat con tu Profesor</h2><p className="text-sm text-slate-600">Pregunta lo que necesites; seguimos trabajando juntos.</p></div></div><div className="mt-5 flex flex-wrap gap-2">{quickQuestions.map((question) => <button key={question} onClick={() => void send(question)} className="rounded-full border border-[#e2d5c1] px-4 py-2 text-sm text-slate-700 hover:border-amber-500 hover:bg-amber-50">{question}</button>)}</div><div className="mt-5 max-h-80 space-y-3 overflow-y-auto rounded-2xl bg-[#e8decb] p-4" aria-live="polite">{history.length === 0 ? <p className="py-4 text-center text-sm text-slate-600">Tus conversaciones aparecerán aquí.</p> : history.map((item) => <div key={item.id} className={`flex ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}><p className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 ${item.role === 'user' ? 'rounded-br-sm bg-sky-700 text-white' : 'rounded-bl-sm bg-[#efe7da] text-slate-800'}`}><b className="mb-1 block text-xs text-slate-600">{item.role === 'user' ? 'Tú' : 'Profesor'}</b>{item.content}</p></div>)}</div><form onSubmit={handleSubmit} className="mt-4 flex gap-2"><input aria-label="Mensaje al profesor" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="¿Qué quieres trabajar hoy?" className="min-w-0 flex-1 rounded-xl border border-[#e2d5c1] bg-[#fffdf9] px-4 py-3 text-slate-900 outline-none focus:border-amber-500"/><button disabled={sending || !message.trim()} className="rounded-xl bg-amber-600 px-5 font-bold text-white disabled:opacity-50"><Send className="inline" size={17}/><span className="sr-only">Enviar</span></button></form>{score && <p className="mt-3 text-xs text-slate-600">Sesión analizada: {score.title}</p>}</section>
  </main>;
}
