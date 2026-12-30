// node tools/compare.mjs <pasta de saída> [1,2,… ou character01.casual,…] — fotos das 4 vistas de cada modelo para conferir com a referência
import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';import {execFileSync} from 'child_process';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=path.resolve(import.meta.dirname,'..'),out=process.argv[2]||'.';
const mt={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary'};
const srv=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)||!fs.existsSync(f)){s.writeHead(404);return s.end();}
 s.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(s);}).listen(0);
await new Promise(r=>srv.once('listening',r));
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1536,height:1024}});p.on('console',m=>m.type()=='error'&&console.log(m.text()));p.on('pageerror',e=>console.log(e.message));
const list=(process.argv[3]||Array.from({length:41},(_,i)=>i+1).join()).split(','),py=c=>JSON.parse(execFileSync('python3',['-c','import json,importlib;'+c],{cwd:import.meta.dirname}));
const axes={...(list.some(isNaN)?py('import build_skins as s;print(json.dumps(s.all_axes()))'):{}),...(list.some(c=>c>12)?py(`import refit;print(json.dumps({i:refit.cuts(i) for i in [${list.filter(c=>c>12)}]}))`):{})};
for(const c of list){const x=axes[c],at=x?`&cx=${[x.CX,x.ZL,x.CB,x.ZR]}&g=${x.GROUND}&s=${x.SCALE||.00192}${x.CUT?`&cut=${x.CUT}`:''}`:'';await p.goto(`http://localhost:${srv.address().port}/tools/compare.html?c=${c}${at}&${process.argv[4]||''}`);await p.waitForFunction('window.ready');await p.screenshot({path:`${out}/model${c}.png`,...(process.argv[5]?{clip:JSON.parse(process.argv[5])}:{})});}
await b.close();srv.close();
