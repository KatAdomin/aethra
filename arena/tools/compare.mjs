// node tools/compare.mjs <pasta de saída> — gera fotos das 4 vistas de cada modelo para conferir com a referência
import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=path.resolve(import.meta.dirname,'..'),out=process.argv[2]||'.';
const mt={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary'};
const srv=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)||!fs.existsSync(f)){s.writeHead(404);return s.end();}
 s.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(s);}).listen(0);
await new Promise(r=>srv.once('listening',r));
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1536,height:1024}});p.on('console',m=>m.type()=='error'&&console.log(m.text()));p.on('pageerror',e=>console.log(e.message));
for(const c of (process.argv[3]||'1,2,3,4,5,6,7,8,9,10').split(',')){await p.goto(`http://localhost:${srv.address().port}/tools/compare.html?c=${c}&${process.argv[4]||''}`);await p.waitForFunction('window.ready');await p.screenshot({path:`${out}/model${c}.png`});}
await b.close();srv.close();
