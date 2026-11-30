# Implantação Nutricomp | versão candidata

A vitrine mantém as imagens, CSS e JavaScript da última versão operacional. As 23 receitas estão ativas no catálogo inicial. A migração reativa apenas o bloqueio automático anterior dos códigos 6 e 6.1, preservando alterações de disponibilidade registradas pela equipe. O servidor valida preços, quantidades, permissões e etapas. Não há cobrança online ou envio automático de mensagens.

## Instalação local
Extraia o ZIP em nova pasta. Use Node.js 22.13+ com node:sqlite. Execute `INICIAR.cmd`; guarde a senha temporária individual. Acesse http://127.0.0.1:4190/. `TESTAR.cmd` executa todas as suítes. O banco nasce vazio de pedidos e não contém dados reais.

## Hospedagem
É necessário servidor com processo Node persistente e volume SQLite durável. Não enviar somente a pasta public para hospedagem estática: ela não executa as APIs. A Netlify estática e a compatibilidade do plano HostGator ainda não foram comprovadas para esta arquitetura. Não contratar ou migrar sem autorização.

Os modelos `ambiente.env.example`, `nutricomp.service.example` e `Caddyfile.example` são exemplos para administrador Linux, não configurações verificadas do host atual. Instale Node na versão suportada, ajuste seu caminho no serviço, crie usuário de sistema dedicado, diretório de aplicação somente leitura e volume privado com acesso restrito. Configure proxy HTTPS com acesso restrito à homologação, mantendo a porta Node no loopback; não exponha a porta diretamente. Use o mesmo ambiente de variáveis no servidor, comandos administrativos e backup. Inicie o administrador com `node server.cjs init-admin` como usuário do serviço e guarde a senha em canal privado. `node server.cjs reset-admin administrador` permite recuperação local e revoga as sessões. Nunca exporte senhas ou arquivos privados para o repositório.

## Aceite antes de liberar produção
- Conferir versão do Node, permissões, HTTPS, autenticação, acesso por perfil, troca de senha e sessão entre dispositivos.
- Realizar pedidos fictícios completos nos dois formatos, aprovação, cozinha, logística e acompanhamento. Confirmar endereço de saída no painel; não alterar o cadastro comercial sem validação do proprietário.
- Revisar informações institucionais, composição de receitas, política de privacidade e prazos de retenção. Confirmar canal WhatsApp, destinatários autorizados e procedimento de atendimento.
- Testar backup, recuperação, alertas de indisponibilidade, capacidade, concorrência, segurança e armazenamento persistente no ambiente final. Realizar revisão de segurança antes de coletar dados reais.
- Medir Lighthouse em ambiente estável. Últimos resultados originais: desktop 64, mobile 51; não há nova medição.
- Inventariar URLs atuais do site e configurar redirecionamentos 301 no proxy/host conforme correspondências verificadas. Preservar a publicação anterior e backup separado.

## Ativação deliberada
Somente depois do aceite: ajustar `NC_PUBLIC_URL` para a origem HTTPS oficial aprovada, `NC_MODE=production` e manter `NC_ENABLE_INDEXING=0` durante os testes finais. Depois da autorização de indexação, definir `NC_ENABLE_INDEXING=1`. O servidor passa a fornecer canonical do ambiente, páginas públicas indexáveis e sitemap atualizado (27 URLs no catálogo inicial), sem indexar API, gestão, cozinha, profissional e acompanhamento. Enviar sitemap ao Search Console somente após publicação aprovada. Essas flags não criam certificados, não alteram DNS e não validam a infraestrutura.

## Backup e reversão
Executar `node server.cjs backup` com o mesmo NC_DATA_DIR do serviço. Guardar cópia criptografada fora do host e validar integridade. Para restaurar: interromper o serviço, preservar toda a pasta original (incluindo WAL/SHM), restaurar snapshot em nova pasta, ajustar permissões e testar antes de redirecionar o serviço. Não sobrescrever banco ativo. Reverter publicação para o release anterior sem apagar pedidos novos; a recuperação de dados deve ser planejada separadamente. Sem alterações no domínio oficial nesta entrega.

## Notificações
O cliente acompanha pelo link privado. A equipe pode preparar mensagem para o WhatsApp do cliente, e há mensagem operacional separada contendo a rota somente para os papéis autorizados. O contato comercial abre WhatsApp após revisão. Nenhum envio automático, SMTP, integração oficial WhatsApp ou pagamento automático configurado. Não confundir preparação com envio. Caso sejam exigidas notificações automáticas, configurar conta e fornecedor autorizados e realizar homologação específica.
