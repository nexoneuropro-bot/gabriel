'use strict';
// Render public catalog from the same SQLite state used by checkout. No fabricated recipe data.
const fs=require('node:fs'),path=require('node:path');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
module.exports=({root,base,production,indexing,state,catalog})=>{
 const read=p=>fs.readFileSync(path.join(root,p),'utf8');
 const template=read('cardapio/index.html');
 const groups={bovina:'Carne bovina',frango:'Frango',suina:'Suína',mar:'Frutos do mar',vegetariano:'Vegetariano'};
 const routes=new Map();
 for(const dir of fs.readdirSync(path.join(root,'cardapio'),{withFileTypes:true}).filter(d=>d.isDirectory())){
   const html=read('cardapio/'+dir.name+'/index.html');const m=html.match(/código\s+([\d.]+)\./i);if(m)routes.set(m[1].replace(/\.$/,''),dir.name);
 }
 for(const d of catalog)if(!routes.has(d.code))routes.set(d.code,'prato-'+d.code.replace('.','-'));
 const slug=d=>routes.get(d.code)||'prato-'+d.code.replace('.','-');
 const uri=d=>'/cardapio/'+slug(d)+'/';
 const canonical=p=>new URL(p,base).href;
 function send(res,content,type='text/html; charset=utf-8',allowIndex=false){if(allowIndex&&indexing)res.removeHeader('X-Robots-Tag');res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'});res.end(content);return true;}
 function meta(html,p,allowIndex,title,description){
   html=html.replaceAll('https://nutricomp-previa-2026.netlify.app',base.origin)
    .replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/gi,`<meta name="robots" content="${allowIndex&&indexing?'index,follow':'noindex,nofollow'}">`)
    .replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/gi,`<link rel="canonical" href="${esc(canonical(p))}">`)
    .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/gi,`<meta property="og:url" content="${esc(canonical(p))}">`);
   if(!/rel="canonical"/.test(html))html=html.replace('</head>',`<link rel="canonical" href="${esc(canonical(p))}"></head>`);
   if(title)html=html.replace(/<title>[^<]*<\/title>/,`<title>${esc(title)}</title>`).replace(/<meta property="og:title" content="[^"]*">/,`<meta property="og:title" content="${esc(title)}">`);
   if(description)html=html.replace(/<meta name="description" content="[^"]*">/,`<meta name="description" content="${esc(description)}">`).replace(/<meta property="og:description" content="[^"]*">/,`<meta property="og:description" content="${esc(description)}">`);
   return html;
 }
 function respond(p,res){
   if(p==='/robots.txt')return send(res,indexing?'User-agent: *\nDisallow: /api/\nDisallow: /gestao/\nDisallow: /cozinha/\nDisallow: /profissional/\nDisallow: /pedido/\nSitemap: '+canonical('/sitemap.xml')+'\n':'User-agent: *\nDisallow: /\n','text/plain; charset=utf-8');
   if(p==='/sitemap.xml'){if(!indexing){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});res.end('Sitemap disponível somente na publicação indexável.');return true;}const urls=['/','/cardapio/','/contato/','/privacidade/',...state().catalog.filter(d=>d.active).map(uri)];return send(res,'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+esc(canonical(u))+'</loc></url>').join('')+'</urlset>','application/xml; charset=utf-8',true);}
   if(p==='/'||p==='/index.html'){
     let html=read('index.html');if(production)html=html.replace('<strong>Ambiente de homologação:</strong> utilize somente dados fictícios. O WhatsApp é um canal externo; nenhum aviso é enviado automaticamente pelo piloto.','<strong>Atendimento:</strong> sua solicitação será revisada pela equipe. Nenhuma cobrança ou mensagem automática será gerada.').replaceAll('não coletado no piloto','não solicitado').replaceAll('Não solicitado neste piloto','Não solicitado').replace('Registrar solicitação de teste','Registrar solicitação');
     return send(res,meta(html,'/',true),undefined,true);
   }
   for(const name of ['contato','privacidade'])if([`/${name}`,`/${name}/`,`/${name}/index.html`].includes(p)){
     let html=read(name+'/index.html');if(name==='privacidade'&&production)html=html.replaceAll('Privacidade do piloto','Política de privacidade').replaceAll('a demonstração Nutricomp','a Nutricomp').replace('neste piloto de homologação da Nutricomp','no atendimento da Nutricomp').replace('<strong>Ambiente de homologação.</strong> Utilize exclusivamente dados fictícios. A seleção fica no navegador; solicitações de teste são armazenadas','A seleção fica no navegador; solicitações são armazenadas').replace('os pedidos de teste do servidor. O piloto não deve receber dados pessoais reais. A política de retenção e os procedimentos de exercício de direitos precisam ser aprovados antes da produção.','os pedidos do servidor. Para solicitar acesso, correção ou exclusão de dados, entre em contato pelo canal oficial.');
     return send(res,meta(html,`/${name}/`,true),undefined,true);
   }
   if(p==='/cardapio'||p==='/cardapio/'||p==='/cardapio/index.html'){
     const dishes=state().catalog;const nav=Object.entries(groups).map(([k,v])=>`<a href="#${k}">${v}</a>`).join('');
     const sections=Object.entries(groups).map(([k,v])=>`<section id="${k}"><h2>${v}</h2><div class="grid">${dishes.filter(d=>d.group===k).map(d=>`<article><small>Código ${esc(d.code)} · 350 g</small><h3>${esc(d.name)}</h3><p>${d.active?'Disponível para seleção':'Temporariamente indisponível'}</p><a href="${uri(d)}">Conhecer esta receita</a></article>`).join('')}</div></section>`).join('');
     const main=`<main><h1>Cardápio de marmitas congeladas de 350 g</h1><p>Conheça as receitas cadastradas e monte sua seleção. Combos de 30, 20 ou 10 unidades, além de opções avulsas.</p><p class="note">Até duas unidades de frutos do mar por combo, com valor dessa categoria sujeito à confirmação comercial. Frete separado e pagamento após aprovação.</p><nav aria-label="Categorias">${nav}</nav>${sections}<p><a class="button" href="/#cardapio">Selecionar pratos e quantidades</a></p></main>`;
     return send(res,meta(template.replace(/<main>[\s\S]*?<\/main>/,main),'/cardapio/',true),undefined,true);
   }
   const match=/^\/cardapio\/([a-z0-9-]+)(?:\/index\.html|\/)?$/.exec(p);if(match){const d=state().catalog.find(x=>slug(x)===match[1]);if(!d){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});res.end('Receita não encontrada.');return true;}const title=d.name+' | Nutricomp',desc=`${d.name}, porção de 350 g. Consulte composição detalhada e alergênicos com a equipe Nutricomp.`;const main=`<main><nav><a href="/cardapio/">Cardápio</a><a href="/cardapio/#${esc(d.group)}">${groups[d.group]||''}</a></nav><h1>${esc(d.name)}</h1><p>Porção de 350 g · código ${esc(d.code)}.</p><p>${d.active?'Disponível para seleção.':'Temporariamente indisponível.'} Consulte a equipe sobre composição detalhada, ingredientes e alergênicos antes de solicitar.</p><a class="button" href="/#cardapio">Montar meu pedido</a></main>`;return send(res,meta(template.replace(/<main>[\s\S]*?<\/main>/,main),uri(d),d.active,title,desc),undefined,d.active);}
   return false;
 }
 function staff(res,p){let html=fs.readFileSync(p,'utf8');if(production)html=html.replace('OPERAÇÃO · AMBIENTE DE HOMOLOGAÇÃO','OPERAÇÃO · ACESSO RESTRITO').replace('Piloto local. Utilize apenas dados fictícios até a validação da hospedagem, segurança e política de privacidade.','Acesso exclusivo da equipe. Proteja os dados dos clientes e não compartilhe credenciais.');return send(res,html)}
 return {respond,staff};
};
