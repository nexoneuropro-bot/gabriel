'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),cp=require('child_process'),{DatabaseSync}=require('node:sqlite');
const PHP=process.env.NC_PHP_BIN||'php',args=process.env.NC_PHP_EXT?['-n','-d','extension_dir='+process.env.NC_PHP_EXT,'-d','extension=pdo_sqlite']:[];
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nc-php-release-')),restored=fs.mkdtempSync(path.join(os.tmpdir(),'nc-php-restore-'));
const base='http://127.0.0.1:4212',origin='https://homologacao.example.invalid',env={...process.env,NC_DATA_DIR:dir,NC_MODE:'production',NC_PUBLIC_URL:origin,NC_ENABLE_INDEXING:'1'};let child;
const cli=(...a)=>cp.execFileSync(PHP,[...args,'manage.php',...a],{env,encoding:'utf8'});
(async()=>{try{
 const secret=cli('init-admin').match(/privado\): (\S+)/)[1];
 child=cp.spawn(PHP,[...args,'-S','127.0.0.1:4212','-t','public','router.php'],{env,stdio:'ignore'});
 for(let i=0;i<100;i++){try{if((await fetch(base+'/api/health')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 const home=await fetch(base+'/');assert.equal(home.status,200);assert.equal(home.headers.get('x-robots-tag'),null);assert.match(await home.text(),/content="index,follow"/);
 const sitemap=await(await fetch(base+'/sitemap.xml')).text();assert.equal((sitemap.match(/<loc>/g)||[]).length,27);assert.ok(sitemap.includes(origin+'/cardapio/'));assert.ok(!sitemap.includes('/gestao/'));
 console.log('PASS produção separada: canonical, 27 URLs e indexação pública deliberada');
 for(const p of ['/api/catalog','/profissional/','/gestao/','/cozinha/','/pedido/acompanhar/'])assert.match((await fetch(base+p)).headers.get('x-robots-tag'),/noindex/);
 for(const p of ['/app.php','/manage.php','/seed.json','/.htaccess','/private-data/nutricomp.sqlite','/nutricomp-config.php','/ops.js'])assert.equal((await fetch(base+p)).status,404,p);
 console.log('PASS arquivos privados e APIs protegidos; painéis sem indexação');
 const login=await fetch(base+'/api/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({username:'administrador',password:secret})});assert.equal(login.status,200);for(const flag of ['HttpOnly','Secure','SameSite=Strict'])assert.ok(login.headers.get('set-cookie').toLowerCase().includes(flag.toLowerCase()));
 console.log('PASS cookie de produção Secure, HttpOnly e SameSite=Strict');
 const snapshot=cli('backup').trim();fs.copyFileSync(snapshot,path.join(restored,'nutricomp.sqlite'));const db=new DatabaseSync(path.join(restored,'nutricomp.sqlite'));assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.equal(JSON.parse(db.prepare('SELECT payload FROM state').get().payload).catalog.filter(x=>x.active).length,23);db.close();
 console.log('PASS snapshot PHP restaurado em diretório isolado com SQLite íntegro');
 assert.match(cli('reset-admin'),/Senha temporária/);
 console.log('PASS recuperação administrativa local sem senha padrão');
}finally{if(child){child.kill();await new Promise(r=>child.once('exit',r));}fs.rmSync(dir,{recursive:true,force:true});fs.rmSync(restored,{recursive:true,force:true});}})().catch(e=>{console.error(e.message);process.exitCode=1;});
