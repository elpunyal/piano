import os from 'node:os';
import path from 'node:path';
import { createProgressStore } from './progressStore.js';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { MidiBridgeHub } from './midiBridge.js';
import { callTeacherLlm, getProviderStatus } from './llmClient.js';
const systemPrompt='Eres una profesora de piano excelente y cercana. Responde en español a una pianista que vuelve tras años y quiere recuperar nivel intermedio y superarlo. Analiza cada compás, técnica, digitación y claridad del pedal con recomendaciones concretas y micro-ejercicios.';
export function lanAddresses(): string[] { return Object.values(os.networkInterfaces()).flatMap(items=>(items||[]).filter(x=>x.family==='IPv4'&&!x.internal).map(x=>x.address)); }
export function createApp(hub: MidiBridgeHub, options: { stateFilePath?: string } = {}) {
 const progressStore = createProgressStore(options.stateFilePath ?? path.resolve(process.cwd(), '.piano-state.json'));
 return async (req: IncomingMessage,res: ServerResponse) => {
  res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, POST, PUT, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');
  if(req.method==='OPTIONS'){res.writeHead(204).end();return;}
  const send=(status:number,data:unknown)=>{res.writeHead(status,{'content-type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
  if(req.method==='GET'&&req.url==='/api/health'){send(200,{ok:true,llm:getProviderStatus(),midiClients:hub.getClientCount(),lanAddresses:lanAddresses()});return;}
  if(req.method==='GET'&&req.url==='/api/state'){send(200,{state:await progressStore.read()});return;}
  if(req.method==='PUT'&&req.url==='/api/state'){
   try {
    const chunks:Buffer[]=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>1024*1024){send(413,{error:'Request body too large'});return;}chunks.push(Buffer.from(chunk));}
    const input=JSON.parse(Buffer.concat(chunks).toString()||'null');
    if(input===null||typeof input!=='object'||Array.isArray(input)||Object.getPrototypeOf(input)!==Object.prototype){send(400,{error:'Invalid state payload'});return;}
    const state=await progressStore.write(input);send(200,{ok:true,state});
   }catch{send(400,{error:'Invalid JSON request'});}
   return;
  }
  if(req.method!=='POST'||!['/api/teacher/feedback','/api/teacher/chat'].includes(req.url||'')){send(404,{error:'Not found'});return;}
  try {
   const chunks:Buffer[]=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>1024*1024){send(413,{error:'Request body too large'});return;}chunks.push(Buffer.from(chunk));}
   const input=JSON.parse(Buffer.concat(chunks).toString()||'{}');
   if(req.url==='/api/teacher/feedback'){
    const userPrompt=`Analiza este ejercicio y ofrece coaching quirúrgico por compás. Informe: ${JSON.stringify(input.report)}. Puntuación: ${JSON.stringify(input.score)}. Progreso: ${JSON.stringify(input.progress)}.`;
    const llm=await callTeacherLlm({systemPrompt,userPrompt});send(200,llm?{source:'llm',diagnosis:llm.text}:{source:'local',diagnosis:input.localDiagnosis??'Sigue practicando despacio, escuchando la precisión rítmica y relajando las manos.'});return;
   }
   const fallback='¡Claro! Practica piano lentamente, con las manos relajadas y atención al ritmo. Si compartes un compás concreto, te ayudaré paso a paso.';
   const llm=await callTeacherLlm({systemPrompt,userPrompt:`Pregunta: ${input.message||''}\nProgreso: ${JSON.stringify(input.progress)}\nPuntuación actual: ${JSON.stringify(input.currentScore)}\nÚltimo informe: ${JSON.stringify(input.lastReport)}`,history:Array.isArray(input.history)?input.history:[]});send(200,llm?{source:'llm',reply:llm.text}:{source:'local',reply:fallback});
  }catch{send(400,{error:'Invalid JSON request'});}
 };
}
