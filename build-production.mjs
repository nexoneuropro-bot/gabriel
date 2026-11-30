import './build-site.mjs';
import fs from 'node:fs';import path from 'node:path';import{fileURLToPath}from'node:url';
const root=path.dirname(fileURLToPath(import.meta.url)),output=path.join(root,'dist-production');
fs.cpSync(path.join(root,'dist'),output,{recursive:true});
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,e.name);if(e.isDirectory())walk(file);else if(e.name.endsWith('.html')){let h=fs.readFileSync(file,'utf8'),route=path.relative(output,file).replaceAll('\\','/');if(!/^(profissional|gestao|cozinha|pedido)\//.test(route))h=h.replace(/<meta name="robots" content="noindex,\s*nofollow">/g,'<meta name="robots" content="index,follow">');h=h.replaceAll('https://nutricomp-previa-2026.netlify.app','https://www.nutricomp.com.br');fs.writeFileSync(file,h);}}}
walk(output);
for(const name of ['robots.txt','sitemap.xml'])fs.copyFileSync(path.join(root,'production-config',name),path.join(output,name));
fs.writeFileSync(path.join(output,'_headers'),'/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n/gestao/*\n  X-Robots-Tag: noindex, nofollow\n/cozinha/*\n  X-Robots-Tag: noindex, nofollow\n/profissional/*\n  X-Robots-Tag: noindex, nofollow\n/pedido/*\n  X-Robots-Tag: noindex, nofollow\n');
console.log('Produção preparada separadamente em dist-production; nenhuma publicação executada.');
