# Nutricomp | candidata à implantação 1.1

Base: `otimizacao.zip` > `SITE_OTIMIZADO.zip` (SHA-256 original BC5AA77F515D4E765CD1276606F1C37672B85B84499FDF5D8A6C52BFCE0A497F). O build anterior fica intacto no arquivo original enviado pelo proprietário. Esta é uma cópia independente, não implantada.

## Abrir no Windows

1. Extraia todos os arquivos em uma pasta nova. Requer Node.js 22.13 ou superior, com `node:sqlite`. Nenhuma dependência npm externa.
2. Execute `INICIAR.cmd`. Na primeira execução, o sistema cria um administrador com senha temporária aleatória. Guarde-a em local privado; não a compartilhe aqui. Troca obrigatória no primeiro acesso. Se necessário, recarregue o navegador após o servidor iniciar.
3. Abra `http://127.0.0.1:4190/` (a prévia anterior em 4187 permanece intacta). Link profissional no rodapé ou `/profissional/`. Login: `administrador`. Após trocar a senha, entre novamente. Crie contas próprias para atendimento, gestão, cozinha e logística. Cada conta recebe senha temporária individual.
4. Use apenas dados fictícios. Selecione um combo, envie uma solicitação, guarde o link privado de acompanhamento. Entre como equipe, confirme composição, valores e frete. A cozinha vê somente pedidos confirmados; avance suas quatro etapas. A logística recebe o pedido liberado; agende, registre a saída e conclua. Para retirada, não há rota.
5. O endereço de origem precisa ser confirmado pelo administrador para gerar rota. O valor dos frutos do mar dentro do combo precisa ser confirmado antes da aprovação comercial. Nenhum pagamento automático. O botão de aviso prepara texto para WhatsApp; não confirma envio e não envia automaticamente.

## Dados e segurança do piloto

Servidor local restrito ao loopback por padrão. SQLite em `private-data/`, fora da pasta pública. Não envie essa pasta junto do site estático. Não há senha padrão, dados reais, credenciais de serviços nem pedidos fictícios pré-inseridos no ZIP. Hash de senha com scrypt; sessões HttpOnly, SameSite=Strict, expiração de oito horas, troca de senha, revogação, limitação básica de tentativas, autorização por papel no servidor. Token de acompanhamento de alta entropia com hash em banco; protocolo sozinho não permite consulta. Preços e quantidades são recalculados no servidor. Sem CPF/CNPJ no piloto; campo desabilitado. Não libera operação real ou conformidade LGPD por si só.

Para backup consistente, execute `node server.cjs backup` na raiz usando o mesmo `NC_DATA_DIR`; guarde a cópia com acesso restrito e criptografia. Para restaurar, pare o servidor, preserve o banco e arquivos WAL/SHM originais em backup separado, restaure o snapshot em uma pasta de dados nova e teste em isolamento. Não restaure sobre banco ativo. `node test-pilot.cjs` usa banco temporário separado e remove os dados de teste. `TESTAR.cmd` executa as três suítes.

## Decisões adotadas no piloto

- As 23 receitas cadastradas estão disponíveis, inclusive 6 e 6.1, por autorização do proprietário. Não houve inclusão de receitas nem alteração dos nomes. A disponibilidade pode ser gerenciada pela equipe posteriormente.
- Node.js + SQLite para provar integração sem contratar serviço, configurar PHP ou modificar HostGator. É uma opção para homologação, não escolha final de infraestrutura.
- Vitrine original preservada, ajuste localizado no botão WhatsApp para evitar sobreposição da prévia do assistente e legibilidade do rodapé. A página de acompanhamento e os painéis operacionais são novos, independentes da simulação original. As páginas demonstrativas antigas ficam inacessíveis pelas rotas profissionais quando o servidor está em execução.
- Catálogo e promoções são lidos do servidor na carga da vitrine. Cardápio público e 23 páginas de receitas são renderizados a partir do banco, com disponibilidade atualizada. As 12 URLs anteriores são preservadas.
- A origem da rota começa vazia até confirmação. O endereço já impresso no material institucional e os dados da empresa devem ser conferidos antes da publicação.

## Testes e limites

- 14/14 suítes de integração HTTP e SQLite (test-pilot.cjs); 7/7 regras originais (test-demo.cjs); 1.080 combinações e oito verificações originais do assistente (test-assistant.cjs).
- Chromium: renderização em memória da vitrine usando o HTML/CSS/JS e ativos locais incorporados, 1366 e 390 px, sem overflow horizontal e abertura do catálogo. O acesso ao servidor pelo navegador deste ambiente foi bloqueado por política (ERR_BLOCKED_BY_ADMINISTRATOR); testes HTTP via Node funcionaram. Não houve teste ponta a ponta da interface com servidor real, nem novo Lighthouse. As capturas em memória não são benchmark.
- Não houve deploy HTTPS, GitHub push, alterações HostGator ou DNS. O relatório de origem indica Netlify sem acesso ao projeto antigo; não usar a conta de outro projeto. Netlify estática não executa este servidor Node persistente diretamente. Antes de publicar, validar hospedagem Node compatível com SQLite em disco persistente, TLS (reverse proxy), permissões, recuperação, segurança, retenção de dados e estabilidade. Configurar NC_PUBLIC_URL com origem HTTPS exata e rede restrita. Não exponha o piloto à internet pública nem utilize dados reais nesta fase.
- O Lighthouse anterior permanece 64 desktop / 51 mobile; ainda falta auditoria em ambiente estável e otimização comprovada. O noindex é padrão. A ativação explícita de produção/indexação foi preparada e testada isoladamente; o Search Console só deve ser ativado após publicação aprovada.
- Próximas pendências: testes E2E de interface, auditoria independente de segurança, backup/restauração em ambiente real, notificações automáticas por fornecedor autorizado, observabilidade, política de retenção/privacidade e homologação comercial. Não há promessa de disponibilidade de produção, nota 9,5 ou ranking SEO.

## Implantação
Leia `implantacao/IMPLANTACAO.md` antes de qualquer publicação. O teste adicional `test-release.cjs` valida migração, SEO de produção em ambiente isolado, recuperação local do administrador e restauração de snapshot. O navegador bloqueou novamente a tentativa E2E por URL; testes de API passaram. Não houve nova medição Lighthouse nem TLS real.
