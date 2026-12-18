import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'node:http';
export type MidiEvent = { type: 'noteon'|'noteoff'|'cc'; [key: string]: unknown };
export class MidiBridgeHub {
  private wss: WebSocketServer;
  constructor(server: Server) {
    this.wss=new WebSocketServer({server,path:'/ws/midi'});
    this.wss.on('connection', socket=>socket.on('message', data=>{try { const event=JSON.parse(data.toString()) as MidiEvent; if(this.valid(event)) this.broadcast(event,socket); } catch { /* ignore malformed input */ }}));
  }
  getClientCount(): number { return this.wss.clients.size; }
  private valid(event: any): event is MidiEvent { return !!event && ['noteon','noteoff','cc'].includes(event.type); }
  private broadcast(event: MidiEvent, except?: WebSocket): void { const message=JSON.stringify(event); for(const client of this.wss.clients) if(client!==except && client.readyState===WebSocket.OPEN) client.send(message); }
  injectEvent(event: MidiEvent): void { if(this.valid(event)) this.broadcast(event); }
  close(): void { for(const client of this.wss.clients) client.close(); this.wss.close(); }
}
