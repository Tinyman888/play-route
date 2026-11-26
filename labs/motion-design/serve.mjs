import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';

const port = Number(process.env.PLAY_ROUTE_LAB_PORT ?? 4341);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Use a local port from 1024 to 65535.');
const origin = 'http://127.0.0.1:' + port;
const marker = '/__play-route-motion-lab';
const signature = 'PLAY_ROUTE_MOTION_LAB';
const openRequested = process.argv.includes('--open');
const types = { '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8' };
const assets = new Map();

async function load(path,type) {
  const body = await readFile(new URL('./dist' + path, import.meta.url));
  assets.set(path,{body,type});
}
try {
  await load('/index.html','text/html; charset=utf-8');
  assets.set('/',assets.get('/index.html'));
  for (const name of await readdir(new URL('./dist/assets/',import.meta.url))) {
    const type = types[name.slice(name.lastIndexOf('.'))];
    if (type) await load('/assets/' + name,type);
  }
} catch (error) {
  console.error('The Motion Design Lab build is missing. From the lab folder, run npm ci and npm run build.');
  throw error;
}

function openBrowser() {
  if (process.platform !== 'win32') return;
  const child = spawn('explorer.exe',[origin + '/'],{detached:true,stdio:'ignore',windowsHide:true});
  child.on('error',()=>console.log('Open ' + origin + '/ in Chrome or Edge.'));
  child.unref();
}

const securityHeaders = {
  'X-Content-Type-Options':'nosniff',
  'Cache-Control':'no-store',
  'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
};
function send(response,status,type,body,method) {
  response.writeHead(status,{...securityHeaders,'Content-Type':type,'Content-Length':Buffer.byteLength(body)});
  response.end(method==='HEAD'?undefined:body);
}
const plain='text/plain; charset=utf-8';
const server=createServer((request,response)=>{
  const {method,url='/',headers:{host}}=request;
  if (host!=='127.0.0.1:'+port) return send(response,403,plain,'Use the local preview address.',method);
  if (method!=='GET'&&method!=='HEAD') return send(response,405,plain,'Method not allowed.',method);
  const path=url.split('?',1)[0];
  if (path===marker) return send(response,200,plain,signature,method);
  const asset=assets.get(path);
  if (asset) return send(response,200,asset.type,asset.body,method);
  return send(response,404,plain,'File not found.',method);
});
server.on('error',async error=>{
  if (error.code==='EADDRINUSE') {
    try {
      if (await (await fetch(origin+marker,{signal:AbortSignal.timeout(1800)})).text()===signature) {
        console.log('Motion Design Lab is already open at '+origin+'/');
        if (openRequested) openBrowser();
        return;
      }
    } catch {}
  }
  console.error('Could not start Motion Design Lab at '+origin+'/. '+error.message);
  process.exitCode=1;
});
server.listen(port,'127.0.0.1',()=>{
  console.log('Play Route Motion Design Lab — '+origin+'/');
  console.log('Press Ctrl+C to stop the lab.');
  if (openRequested) openBrowser();
});
