<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
require __DIR__.'/app.php';
$cmd=$argv[1]??'';
if($cmd==='init-admin'){
 if(query("SELECT COUNT(*) FROM users WHERE role='administrador'")->fetchColumn())throw new RuntimeException('Administrador já existe.');
 $p=substr(token(),0,32);create_user('administrador','Administrador Nutricomp','administrador',$p);echo "Usuário: administrador\nSenha temporária (guarde em canal privado): $p\nTroca obrigatória no primeiro acesso.\n";
}elseif($cmd==='reset-admin'){
 $name=strtolower($argv[2]??'administrador');if(!query("SELECT username FROM users WHERE username=? AND role='administrador'",[$name])->fetch())throw new RuntimeException('Administrador não encontrado.');$p=substr(token(),0,32);query('UPDATE users SET password=?,active=1,must_change=1 WHERE username=?',[password_store($p),$name]);query('DELETE FROM sessions WHERE username=?',[$name]);echo "Usuário: $name\nSenha temporária (guarde em canal privado): $p\nTroca obrigatória no primeiro acesso.\n";
}elseif($cmd==='backup'){
 $dest=$data.'/backup-'.time().'-'.bin2hex(random_bytes(4)).'.sqlite';$db->exec('VACUUM INTO '.$db->quote($dest));chmod($dest,0600);echo $dest."\n";
}else {fwrite(STDERR,"Uso: php manage.php init-admin | reset-admin [usuário] | backup\n");exit(1);}
