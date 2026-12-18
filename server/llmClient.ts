export type TeacherHistory = { role: 'user' | 'assistant'; content: string }[];
export type LlmParams = { systemPrompt: string; userPrompt: string; history?: TeacherHistory; fetchFn?: typeof fetch };
type Provider = 'gemini' | 'claude' | 'openai' | 'ollama' | 'none';
function config() {
  const keys: Record<string, string | undefined> = { gemini: process.env.GEMINI_API_KEY, claude: process.env.ANTHROPIC_API_KEY, openai: process.env.OPENAI_API_KEY, ollama: process.env.OLLAMA_URL };
  const selected = (process.env.LLM_PROVIDER || (keys.gemini ? 'gemini' : keys.claude ? 'claude' : keys.openai ? 'openai' : 'none')) as Provider;
  const provider: Provider = ['gemini','claude','openai','ollama','none'].includes(selected) ? selected : 'none';
  const configured = provider === 'ollama' ? !!keys.ollama : provider !== 'none' && !!keys[provider];
  const model = provider === 'gemini' ? 'gemini-1.5-flash' : provider === 'claude' ? 'claude-3-5-sonnet-latest' : provider === 'openai' ? 'gpt-4o-mini' : provider === 'ollama' ? process.env.OLLAMA_MODEL || 'llama3.2' : 'none';
  return { provider, configured, model, key: keys[provider], url: process.env.OLLAMA_URL };
}
export function getProviderStatus(): { configured: boolean; provider: string; model: string } { const { configured, provider, model } = config(); return { configured, provider, model }; }
export async function callTeacherLlm(params: LlmParams): Promise<{ text: string; provider: string } | null> {
  const c = config(); if (!c.configured) return null;
  const fetchFn = params.fetchFn || fetch;
  const history = (params.history || []).map(({ role, content }) => ({ role, content }));
  try {
    let url = '', headers: Record<string,string> = { 'content-type':'application/json' }, body: unknown;
    if (c.provider === 'gemini') { url=`https://generativelanguage.googleapis.com/v1beta/models/${c.model}:generateContent?key=${encodeURIComponent(c.key!)}`; body={systemInstruction:{parts:[{text:params.systemPrompt}]},contents:[...history.map(x=>({role:x.role==='assistant'?'model':'user',parts:[{text:x.content}]})),{role:'user',parts:[{text:params.userPrompt}]}]}; }
    else if (c.provider === 'claude') { url='https://api.anthropic.com/v1/messages'; headers={...headers,'x-api-key':c.key!,'anthropic-version':'2023-06-01'}; body={model:c.model,max_tokens:1024,system:params.systemPrompt,messages:[...history,{role:'user',content:params.userPrompt}]}; }
    else if (c.provider === 'openai') { url='https://api.openai.com/v1/chat/completions'; headers={...headers,authorization:`Bearer ${c.key}`}; body={model:c.model,messages:[{role:'system',content:params.systemPrompt},...history,{role:'user',content:params.userPrompt}]}; }
    else { url=`${(c.url || '').replace(/\/$/,'')}/api/chat`; body={model:c.model,stream:false,messages:[{role:'system',content:params.systemPrompt},...history,{role:'user',content:params.userPrompt}]}; }
    const response=await fetchFn(url,{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(20000)}); if(!response.ok) return null;
    const data:any=await response.json(); const text=c.provider==='gemini'?data.candidates?.[0]?.content?.parts?.map((p:any)=>p.text).join(''):c.provider==='claude'?data.content?.map((p:any)=>p.text).join(''):c.provider==='ollama'?data.message?.content:data.choices?.[0]?.message?.content;
    return typeof text==='string' && text ? {text,provider:c.provider}:null;
  } catch { return null; }
}
