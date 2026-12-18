import { createServer } from 'node:http';
import { MidiBridgeHub } from './midiBridge.js';
import { createApp, lanAddresses } from './app.js';
const server=createServer();const hub=new MidiBridgeHub(server);server.on('request',createApp(hub));
const port=Number(process.env.PORT)||3001;
server.listen(port,'0.0.0.0',()=>{console.log(`Piano server listening on http://0.0.0.0:${port}`);for(const address of lanAddresses())console.log(`iPad: http://${address}:${port}`);});
