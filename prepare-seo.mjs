import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url)),demo=path.join(root,'demo');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(demo,'catalog.js'),'utf8'),ctx);
const dishes=ctx.window.NC_CATALOG,escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const groups={bovina:'Carne bovina',frango:'Frango',suina:'Suína',mar:'Frutos do mar',vegetariano:'Vegetariano'};
const confirmed=new Set(['1','2.1','4','14.1','16','1.1','2','4.1','8.1','14','15','16.1']);
const styles=`@font-face{font-family:Inter;src:url('/fonts/inter-latin.woff2')}@font-face{font-family:Fraunces;src:url('/fonts/fraunces-600.woff2')}*{box-sizing:border-box}body{margin:0;background:#f8efdf;color:#123323;font:16px/1.6 Inter,Arial,sans-serif}header,footer{background:#002d1b;color:#fff3de;padding:20px max(5%,calc((100% - 1200px)/2))}header a{color:inherit;text-decoration:none}header strong{letter-spacing:.1em}main{max-width:1200px;margin:auto;padding:40px 24px}h1,h2{font-family:Fraunces,Georgia,serif;line-height:1.1}h1{font-size:clamp(32px,5vw,54px)}h2{font-size:30px;margin-top:36px}a{color:#174a31}nav{display:flex;gap:15px;flex-wrap:wrap}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:16px}article{background:#fff9ec;border:1px solid #dbc7a5;border-radius:15px;padding:22px}article h3{font-size:18px;line-height:1.4;margin:6px 0 12px}.button{display:inline-block;padding:10px 20px;background:#a9571c;color:#fff8e7;border-radius:30px;text-decoration:none}small{font-size:13px}.note{border-left:3px solid #c78035;padding-left:15px}footer a{color:#f4c78f}`;
function page(title,desc,body,url,structured){return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${escape(title)} | Nutricomp</title><meta name="description" content="${escape(desc)}"><meta property="og:type" content="website"><meta property="og:locale" content="pt_BR"><meta property="og:url" content="https://nutricomp-previa-2026.netlify.app${url}"><meta property="og:title" content="${escape(title)} | Nutricomp"><meta property="og:description" content="${escape(desc)}"><meta property="og:image" content="https://nutricomp-previa-2026.netlify.app/media/hero-referencia.webp"><link rel="canonical" href="https://nutricomp-previa-2026.netlify.app${url}"><style>${styles}</style>${structured?`<script type="application/ld+json">${JSON.stringify(structured).replaceAll('<','\\u003c')}</script>`:''}</head><body><header><a href="/">NUTRICOMP · COMIDA DE VERDADE</a></header><main>${body}</main><footer><a href="/contato/">Contato</a> · <a href="/privacidade/">Privacidade</a> · (11) 93394-4302</footer></body></html>`;}
function write(route,html){const dir=path.join(demo,route);fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'index.html'),html);}
const intro='<h1>Cardápio de marmitas congeladas de 350 g</h1><p>Conheça as receitas cadastradas e monte sua seleção. Combos de 30, 20 ou 10 unidades, além de opções avulsas.</p><p class="note">Disponibilidade e composição final confirmadas pela equipe. Até duas unidades de frutos do mar por combo, com valor dessa categoria sujeito à confirmação comercial. Frete separado e pagamento após aprovação.</p>';
const navigation='<nav aria-label="Categorias">'+Object.entries(groups).map(([id,label])=>`<a href="#${id}">${label}</a>`).join('')+'</nav>';
let sections='';const routes=['/','/cardapio/','/contato/','/privacidade/'];
for(const [id,label] of Object.entries(groups)){
 sections+=`<section id="${id}"><h2>${label}</h2><div class="grid">`;
 for(const d of dishes.filter(d=>d.group===id)){
  const route='/cardapio/'+slug(d.name)+'/';
  sections+=`<article><small>Código ${escape(d.code)} · 350 g</small><h3>${escape(d.name)}</h3>${confirmed.has(d.code)?`<a href="${route}">Conhecer esta receita</a>`:'<p>Detalhes e disponibilidade a confirmar com a equipe.</p>'}</article>`;
  if(confirmed.has(d.code)){
   routes.push(route);
   write(route.slice(1),page(d.name,d.name+' em porção de 350 g. Consulte a disponibilidade no atendimento Nutricomp.',`<nav><a href="/cardapio/">Cardápio</a><a href="/cardapio/#${id}">${label}</a></nav><h1>${escape(d.name)}</h1><p>Porção de 350 g · código ${escape(d.code)}.</p><p>Receita do catálogo Nutricomp. Consulte a equipe sobre disponibilidade, composição detalhada, ingredientes e alergênicos antes de solicitar.</p><a class="button" href="/#cardapio">Montar meu pedido</a>`,route,{'@context':'https://schema.org','@type':'Product',name:d.name,sku:d.code,brand:{'@type':'Brand',name:'Nutricomp'},weight:{'@type':'QuantitativeValue',value:350,unitCode:'GRM'}}));
  }
 }
 sections+='</div></section>';
}
write('cardapio',page('Cardápio de marmitas congeladas em São Paulo','Receitas de 350 g, combos e seleção manual de marmitas Nutricomp em São Paulo.',intro+navigation+sections+'<p><a class="button" href="/#cardapio">Selecionar pratos e quantidades</a></p>','/cardapio/'));
let home=fs.readFileSync(path.join(demo,'index.html'),'utf8');
if(!home.includes('property="og:title"'))home=home.replace('</head>',`<link rel="canonical" href="https://nutricomp-previa-2026.netlify.app/"><meta property="og:type" content="website"><meta property="og:title" content="Nutricomp | Marmitas congeladas de 350 g em São Paulo"><meta property="og:description" content="Comida de verdade para sua rotina. Conheça as receitas e monte seu combo."><meta property="og:image" content="https://nutricomp-previa-2026.netlify.app/media/hero-referencia.webp"><script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'FoodEstablishment',name:'Nutricomp',legalName:'Nutricomp Companhia de Nutrição Ltda.',telephone:'+55-11-93394-4302',address:{'@type':'PostalAddress',streetAddress:'Rua Comendador José Xavier Gouveia, 26',addressLocality:'São Paulo',addressRegion:'SP',postalCode:'01319-060',addressCountry:'BR'},sameAs:['https://www.instagram.com/nutricaonutricomp/']})}</script></head>`);
home=home.replace('<a class="btn btn-primary" href="#cardapio">Ver cardápio completo','<a class="btn btn-primary" href="cardapio/">Ver cardápio completo');
fs.writeFileSync(path.join(demo,'index.html'),home);
fs.mkdirSync(path.join(root,'production-config'),{recursive:true});
fs.writeFileSync(path.join(root,'production-config/sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+routes.map(r=>`<url><loc>https://www.nutricomp.com.br${r}</loc></url>`).join('')+'</urlset>');
fs.writeFileSync(path.join(root,'production-config/robots.txt'),'User-agent: *\nAllow: /\nDisallow: /profissional/\nDisallow: /gestao/\nDisallow: /cozinha/\nDisallow: /pedido/\nSitemap: https://www.nutricomp.com.br/sitemap.xml\n');
fs.writeFileSync(path.join(root,'production-config/REDIRECIONAMENTOS.txt'),'Preparação, sem alteração do domínio oficial. URLs existentes /contato/ e /privacidade/ preservadas. Levantar URLs antigas com tráfego no Search Console antes de definir redirecionamentos 301. Não redirecionar receitas divergentes automaticamente.\n');
console.log('Cardápio estático, '+(routes.length-4)+' páginas de receitas e configuração SEO separada preparados.');
