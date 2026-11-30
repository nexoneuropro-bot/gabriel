'use strict';
document.addEventListener('DOMContentLoaded',()=>{
 const B=window.NC_BRIDGE,workspace=document.getElementById('orderWorkspace');let profile='variedade',quantity=30;
 function preview(){const p=B.PROFILES.find(p=>p.id===profile);const mix=B.distribute(quantity,p);document.getElementById('phoneQty').textContent=quantity;const photos=['marmitas-legumes.jpeg','marmitas-reais-mesa.jpeg','marmita-real-destaque.jpeg','preparo-real-legumes.jpeg'];document.getElementById('phoneRecipes').replaceChildren(...Object.entries(mix).map(([code,qty],i)=>{const dish=B.DISHES.find(d=>d.code===code);const row=document.createElement('div');row.className='phone-recipe';const img=document.createElement('img');img.src='media/'+photos[i%4];img.alt='';const text=document.createElement('span'),title=document.createElement('b'),n=document.createElement('small');title.textContent=dish.name;n.textContent=qty+' unidades';text.append(title,n);row.append(img,text);return row;}));}
 function activate(btn,selector){document.querySelectorAll(selector).forEach(el=>el.setAttribute('aria-pressed',String(el===btn)));}
 document.querySelectorAll('[data-routine]').forEach(btn=>btn.addEventListener('click',()=>{profile=btn.dataset.routine;activate(btn,'[data-routine]');preview();}));
 document.querySelectorAll('[data-quantity]').forEach(btn=>btn.addEventListener('click',()=>{quantity=Number(btn.dataset.quantity);activate(btn,'[data-quantity]');preview();}));
 document.querySelectorAll('.meal-options button').forEach(btn=>btn.addEventListener('click',()=>activate(btn,'.meal-options button')));
 document.getElementById('startAssistant').addEventListener('click',e=>{e.stopImmediatePropagation();B.state.qty=quantity;B.beginWizard(profile);},true);
 document.addEventListener('click',e=>{const target=e.target.closest('[data-combo],a[href^="#"]');if(!target)return;const href=target.getAttribute('href');if(target.hasAttribute('data-combo')||['#cardapio','#montagem','#sobre'].includes(href))workspace.hidden=false;
if(href==='#cardapio'){e.preventDefault();const title=document.getElementById('titulo-menu');title.focus({preventScroll:true});title.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}},true);
 document.querySelector('.workspace-close').addEventListener('click',()=>{workspace.hidden=true;document.querySelector('.hero').scrollIntoView({behavior:'auto'});document.querySelector('.hero-buttons a').focus({preventScroll:true});});
 document.getElementById('menuList').addEventListener('click',e=>{const b=e.target.closest('[data-select-recipe]');if(!b)return;workspace.hidden=false;if(B.state.qty){B.adjust(b.dataset.selectRecipe,1);document.getElementById('montagem').scrollIntoView();}else{document.getElementById('comboSelector').focus();document.getElementById('montagem').scrollIntoView();}});
function revealHash(){if(['#cardapio','#montagem','#sobre'].includes(location.hash))workspace.hidden=false;}
 window.addEventListener('hashchange',revealHash);revealHash();preview();
});
