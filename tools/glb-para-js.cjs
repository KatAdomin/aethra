// Converte um modelo .glb num arquivo .js (texto base64) para lugares que não servem .glb (ex.: a página do Claude).
// Uso: node tools/glb-para-js.cjs assets/models/heroina.glb js/content/heroina_glb.js
const fs = require('fs');
const [src, dst] = process.argv.slice(2);
const b64 = fs.readFileSync(src).toString('base64');
fs.writeFileSync(dst, `// Gerado por tools/glb-para-js.cjs a partir de ${src} — não edite à mão.\nexport default '${b64}';\n`);
console.log(dst, (b64.length / 1048576).toFixed(2) + ' MB');
