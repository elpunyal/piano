type Voice = { release: () => void };
export class PianoAudioEngine {
 private voices = new Map<number, Voice>(); private held = new Set<number>(); private sustainDown = false; private ready = false; private synth: any = null; private click: any = null;
 async init(): Promise<void> { if (typeof window==='undefined'||!('AudioContext' in window)) return; try { const Tone=await import('tone'); await Tone.start(); this.synth=new Tone.PolySynth(Tone.Synth).toDestination(); this.click=new Tone.MembraneSynth().toDestination(); this.ready=true; } catch { this.ready=false; } }
 noteOn(pitch:number,velocity:number):void { if(!Number.isInteger(pitch)||pitch<0||pitch>127)return; this.held.delete(pitch); if(this.ready&&this.synth)this.synth.triggerAttack(this.frequency(pitch),undefined,Math.max(0,Math.min(1,velocity/127))); this.voices.set(pitch,{release:()=>{if(this.ready&&this.synth)this.synth.triggerRelease(this.frequency(pitch));}}); }
 noteOff(pitch:number):void {if(this.sustainDown){this.held.add(pitch);return;}this.release(pitch);}
 setSustain(down:boolean):void {this.sustainDown=down;if(!down){for(const pitch of this.held)this.release(pitch);this.held.clear();}}
 isSustainDown():boolean{return this.sustainDown;} getSustainedNotes():Set<number>{return new Set(this.held);}
 playMetronomeClick(accent:boolean):void {if(this.ready&&this.click)this.click.triggerAttackRelease(accent?'C6':'C5','16n');}
 stopAll():void {this.sustainDown=false;this.held.clear();for(const voice of this.voices.values())voice.release();this.voices.clear();}
 dispose():void {this.stopAll();this.synth?.dispose();this.click?.dispose();this.synth=null;this.click=null;this.ready=false;}
 private release(pitch:number):void {this.voices.get(pitch)?.release();this.voices.delete(pitch);}
 private frequency(pitch:number):string{return `${['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][pitch%12]}${Math.floor(pitch/12)-1}`;}
}
