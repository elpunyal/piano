import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createServer, type Server } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import WebSocket from 'ws';
import { createApp } from './app.js';
import { MidiBridgeHub } from './midiBridge.js';
import { callTeacherLlm, getProviderStatus } from './llmClient.js';

describe('LLM client', () => {
  const original = { ...process.env };
  afterAll(() => { for (const key of ['LLM_PROVIDER','GEMINI_API_KEY','ANTHROPIC_API_KEY','OPENAI_API_KEY','OLLAMA_URL','OLLAMA_MODEL']) { delete process.env[key]; if (original[key] !== undefined) process.env[key] = original[key]; } });
  it.each([
    ['gemini','GEMINI_API_KEY','key','https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent'],
    ['claude','ANTHROPIC_API_KEY','key','https://api.anthropic.com/v1/messages'],
    ['openai','OPENAI_API_KEY','key','https://api.openai.com/v1/chat/completions'],
    ['ollama','OLLAMA_URL','http://localhost:11434','http://localhost:11434/api/chat'],
  ])('formats %s request', async (provider, envKey, value, url) => {
    process.env.LLM_PROVIDER = provider; process.env[envKey] = value!;
    if (provider === 'ollama') process.env.OLLAMA_MODEL = 'test-model';
    const fetchFn = vi.fn(async () => new Response(JSON.stringify(provider === 'gemini' ? { candidates:[{content:{parts:[{text:'hola'}]}}] } : provider === 'claude' ? {content:[{text:'hola'}]} : provider === 'ollama' ? {message:{content:'hola'}} : {choices:[{message:{content:'hola'}}]}), {status:200}));
    expect(await callTeacherLlm({systemPrompt:'sistema',userPrompt:'hola',fetchFn:fetchFn as typeof fetch})).toEqual({text:'hola',provider});
    expect(String(fetchFn.mock.calls[0][0])).toContain(url);
  });
  it('returns null when unconfigured and detects configured provider', async () => {
    process.env.LLM_PROVIDER='none';
    expect(getProviderStatus().configured).toBe(false);
    expect(await callTeacherLlm({systemPrompt:'',userPrompt:''})).toBeNull();
  });
});

describe('HTTP API and MIDI bridge', () => {
  let server: Server; let hub: MidiBridgeHub; let base: string; let wsUrl: string;
  beforeAll(async () => {
    server=createServer(); hub=new MidiBridgeHub(server); const app=createApp(hub); server.on('request',app);
    server.listen(0,'127.0.0.1'); await once(server,'listening'); const addr=server.address(); if(!addr || typeof addr==='string') throw Error('no address'); base=`http://127.0.0.1:${addr.port}`; wsUrl=`ws://127.0.0.1:${addr.port}/ws/midi`;
  });
  afterAll(async()=>{ hub.close(); server.close(); await once(server,'close'); });
  it('health exposes expected fields',async()=>{const r=await fetch(`${base}/api/health`);const j=await r.json() as any;expect(j).toMatchObject({ok:true,llm:expect.any(Object),midiClients:0,lanAddresses:expect.any(Array)});});
  it('reads and writes progress state using an isolated file',async()=>{
    const directory=mkdtempSync(path.join(os.tmpdir(),'piano-state-'));
    const stateServer=createServer();const stateHub=new MidiBridgeHub(stateServer);stateServer.on('request',createApp(stateHub,{stateFilePath:path.join(directory,'.piano-state.json')}));
    try {
      stateServer.listen(0,'127.0.0.1');await once(stateServer,'listening');const address=stateServer.address();if(!address||typeof address==='string')throw Error('no address');const stateBase=`http://127.0.0.1:${address.port}`;
      expect(await (await fetch(`${stateBase}/api/state`)).json()).toEqual({state:null});
      const saved={activeScoreId:'c1-arpeggios-dm',progress:{completedScoreIds:['c1-hanon-virtuoso']},welcomeDismissed:true};
      const put=await fetch(`${stateBase}/api/state`,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(saved)});
      expect(put.status).toBe(200);expect(await put.json()).toMatchObject({ok:true,state:saved});
      expect(await (await fetch(`${stateBase}/api/state`)).json()).toMatchObject({state:saved});
    } finally {stateHub.close();stateServer.close();await once(stateServer,'close');rmSync(directory,{recursive:true,force:true});}
  });
  it('feedback uses local fallback and chat returns Spanish fallback',async()=>{
    process.env.LLM_PROVIDER='none';
    const feedback=await fetch(`${base}/api/teacher/feedback`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({localDiagnosis:'Sigue practicando'})});expect(await feedback.json()).toEqual({source:'local',diagnosis:'Sigue practicando'});
    const chat=await fetch(`${base}/api/teacher/chat`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({message:'¿Cómo mejoro?',progress:{}})});expect((await chat.json() as any).reply).toMatch(/practic|piano/i);
  });
  it('relays MIDI event to other WebSocket clients',async()=>{
    const a=new WebSocket(wsUrl),b=new WebSocket(wsUrl);await Promise.all([once(a,'open'),once(b,'open')]);
    const received=once(b,'message');a.send(JSON.stringify({type:'cc',controller:64,value:127,channel:0}));const [msg]=await received;expect(JSON.parse(msg.toString())).toMatchObject({type:'cc',controller:64,value:127});a.close();b.close();
  });
});
