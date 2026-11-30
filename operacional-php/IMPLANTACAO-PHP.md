# Nutricomp — backend PHP/SQLite

Adaptação autorizada exclusivamente para o backend. Os 116 arquivos públicos originais, incluindo HTML, CSS, JavaScript, fotografias e fontes, permanecem idênticos. Somente index.php e .htaccess foram acrescentados à raiz pública. Nenhum serviço contratado ou domínio alterado.

## Requisitos da conta

PHP 8.2 ou superior, PDO com driver SQLite, funções password_hash/password_verify, random_bytes, mod_rewrite e acesso de escrita a diretório privado persistente. A validação local foi executada em PHP 8.6.0 oficial; a versão e extensões do servidor HostGator ainda precisam ser verificadas. Não use o servidor de desenvolvimento PHP para publicação externa.

## Estrutura e homologação

1. Preservar release e banco anteriores. Enviar a pasta completa para um diretório de aplicação fora da raiz pública, por exemplo /home/USUARIO/nutricomp-php. O DocumentRoot da homologação deve apontar SOMENTE para a subpasta public. Nunca apontar para a raiz do pacote.
2. Criar /home/USUARIO/nutricomp-dados em disco persistente privado, acessível apenas pelo usuário da aplicação. Não usar /tmp ou pasta pública. Confirmar permissões, quota, locking e suporte WAL no volume real.
3. Copiar config.example.php para /home/USUARIO/nutricomp-config.php, fora da raiz pública e do repositório. Ajustar origem HTTPS exata, diretório privado, NC_MODE=homologacao e NC_ENABLE_INDEXING=0. O caminho alternativo pode ser indicado em NC_CONFIG. Variáveis de ambiente prevalecem sobre o arquivo.
4. Ativar HTTPS e proteção de acesso no servidor da homologação antes de liberar externamente. Configurar autenticação na camada web pelo painel, preservando /api/ na mesma origem; não criar usuários ou senhas em arquivos públicos. O login da equipe protege as APIs internas, mas não substitui a proteção da homologação inteira.
5. Inicializar o administrador via Terminal/SSH privado: NC_CONFIG=/home/USUARIO/nutricomp-config.php php manage.php init-admin. A senha aleatória aparece somente nesse terminal. Guardar em canal privado; trocar no primeiro acesso. Caso o plano não ofereça Terminal/SSH, solicitar execução administrativa ao provedor. Não criar instalador público para contornar essa restrição.
6. Entrar em /profissional/ e cadastrar contas individuais. Os papéis administrador, gestor, atendimento, cozinha e logística usam as mesmas APIs e os mesmos painéis preservados.
7. Repetir um pedido fictício no host: cadastro público → confirmação comercial → quatro etapas de cozinha → agendamento → entrega/retirada. Conferir acompanhamento por link privado e ausência da rota para cliente/cozinha. Confirmar endereço de saída no painel.

## Testes executados

node test-api.cjs usa PHP disponível no PATH, ou NC_PHP_BIN para outro caminho. Somente para runtime portátil sem php.ini, NC_PHP_EXT aponta para o diretório de extensões. Node é necessário para executar o harness de testes em desenvolvimento, não para servir o site na HostGator.

As mesmas 14 suítes de integração Node/SQLite foram executadas contra PHP/SQLite: autenticação, troca obrigatória, revogação, permissões, preços, quantidades, idempotência, frutos do mar, catálogo, confirmação, cozinha, logística, rotas, promoções, persistência e recuperação. O teste test-release-php.cjs acrescenta configuração de produção isolada, sitemap com 27 URLs, arquivos privados inacessíveis, cookie Secure/HttpOnly/SameSite, restauração de snapshot e reset do administrador.

## Senhas e migração do Node

O PHP grava hashes próprios via password_hash, com pré-hash SHA-384 para suportar integralmente senhas longas. Não usa senha padrão. Hashes scrypt do backend Node NÃO são aceitos pelo PHP. Não compartilhar um banco ativo entre os dois servidores. Para eventual migração de banco existente, parar o Node, copiar snapshot para diretório novo, preservar pedidos e catálogos, e reinicializar as credenciais via recuperação administrativa e reset individual. Invalidar sessões anteriores antes de liberar. Não foi migrado nenhum dado real nesta entrega.

## Backup e restauração

Com o mesmo NC_CONFIG, executar php manage.php backup. O snapshot é criado com VACUUM INTO no diretório privado. Copiar com acesso restrito e criptografia para armazenamento externo autorizado. Testar PRAGMA integrity_check e pedidos em recuperação isolada regularmente.

Para restaurar: ativar manutenção, interromper acessos de escrita, preservar a pasta atual completa (incluindo WAL/SHM), recuperar o snapshot como nutricomp.sqlite em um diretório novo, conferir integridade e permissões e só então alterar NC_DATA_DIR. Invalidar sessões recuperadas antes de reabrir o acesso. Nunca sobrescrever banco em uso.

Recuperação administrativa: php manage.php reset-admin administrador. Revoga sessões desse usuário e exige troca da senha temporária. Funcionários podem ser recuperados pelo administrador no painel. Não há recuperação automática por e-mail ou notificações automáticas.

## Reversão e aprovação

Reverter o código para o release anterior preservando o banco e os pedidos novos. Não apontar o Node para um banco alterado pelo PHP sem plano de restauração e reset de contas. A reversão dos dados é uma operação separada, com backup prévio e conciliação dos pedidos.

Após homologação e aprovação expressa, configurar NC_MODE=production e origem oficial aprovada, inicialmente com NC_ENABLE_INDEXING=0. Liberar indexação com NC_ENABLE_INDEXING=1 somente após autorização. Essas configurações não alteram DNS nem criam certificados. Metas Lighthouse e estabilidade devem ser medidas na hospedagem real; a adaptação não promete pontuação nova por mudar apenas o backend.
