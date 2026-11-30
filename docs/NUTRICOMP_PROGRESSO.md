# Nutricomp | PROGRESSO do Codex

**Criado em 27/11/2026.** Este arquivo é o checkpoint para economizar saldo e evitar recontar histórico.

- [x] Especificado [portal da cozinha e rastreamento](NUTRICOMP_COZINHA_RASTREIO_PEDIDOS.md) (ainda não implementado).\n- [x] Especificadas [notificações por e-mail/WhatsApp e link privado de status](NUTRICOMP_NOTIFICACOES_CLIENTE.md) (ainda não implementadas).\n- [ ] Implementar após backend seguro: portal cozinha → aviso por e-mail/fila + rastreio privado → WhatsApp assistido. Automação oficial WhatsApp só após autorização de custos.\n\n## Estado de referência

- [x] Especificação funcional detalhada do **painel de gestão**: [NUTRICOMP_PAINEL_GESTAO_COMPLETO.md](NUTRICOMP_PAINEL_GESTAO_COMPLETO.md).
- [ ] Planejar implementação do painel **em tarefas curtas**: autenticação/pedidos → cardápio/disponibilidade → promoções → clientes/produção/logística → publicação segura.

- [x] Briefing consolidado no GitHub.
- [x] Regras de segurança para edições em `nutricomp/` e `hostgator/`.
- [x] Site oficial Nutricomp publicado e checkout WhatsApp validado manualmente pelo proprietário.
- [ ] Confirmar qual commit corresponde ao código da produção. **A branch original não é espelho confirmado da HostGator.**
- [x] Sprint 0: prévia premium, auditoria SEO e capturas desktop/mobile entregues; aprovação comercial pendente.
- [ ] Sprint 1: implementar e testar histórico de pedidos e km estimado na HostGator com banco privado.
- [ ] Sprint 2: cadastrar/bloquear pratos e campanhas promocionais no painel com validação no servidor.
- [ ] Sprint 3: backup, instalação controlada, reversão e validação em produção.

## Regra de trabalho
Uma sprint pequena por sessão. **Não implementar a próxima sprint sem validação da anterior.** Não consumir saldo com instalações pagas ou verificações repetitivas. Não publicar sem aprovação.

## Campos para registrar a PR atual
- Sprint:
- Objetivo em uma frase:
- Arquivos alterados:
- Prévia / screenshots:
- Testes feitos e resultados:
- Pendências reais:
- Próxima única ação:
- Commit / PR:

## Testes básicos de aceite
- Combo 30/20/10 e totais corretos; avulsas secundárias.
- Fluxo "Me ajude a escolher" mantém seleção no checkout.
- Pedido WhatsApp não revela CPF/CNPJ.
- Promoção calculada no servidor, com vigência; prato bloqueado nunca vendido.
- Painel com login e dados guardados fora da raiz web; histórico de confirmados diferente de solicitações.
- 360 e 390 px sem rolagem lateral, foco de teclado, sem sobreposição de botões.
- SEO técnico sem indexar painel/preview e sem dados inventados.

## Sprint 0 | 27/11/2026 · Entrega para revisão

- Objetivo: revisar a home e priorizar SEO antes de editar produção.
- Arquivos: `docs/nutricomp-sprint-0/previa.html`, `docs/nutricomp-sprint-0/README.md` e este registro.
- Prévia e relatório: [Sprint 0](nutricomp-sprint-0/README.md). Prévia autônoma responsiva, com fotos públicas e finalização simulada. Nenhuma publicação.
- Testes iniciais: GETs públicos, comparação SHA-256, sintaxe JS e lógica de preços, seleção manual/assistida, resumo sem documentos e âncoras com DOM simulado.
- Continuação em 27/11/2026: revisão no navegador em 360/390/768/1440 px, sem rolagem horizontal da página. Hero, menu móvel, combos, assistente e resumo simulado revisados. Capturas [desktop](nutricomp-sprint-0/captura-desktop.jpg) e [celular](nutricomp-sprint-0/captura-mobile.jpg) registradas.
- Correções isoladas na prévia: foco mantido nos ajustes de quantidade e perfil, foco no título ao avançar etapas, contato flutuante oculto até 830 px para não cobrir controles.
- Aceite funcional observado: R$ 220/380/510 para 10/20/30, limite de dois peixes, 30 unidades sugeridas preservadas no resumo, marketing desmarcado e mensagem apenas local com dados fictícios. Skip link, Tab no assistente, Escape e retorno do foco verificados; noindex mantido. `node --check` passou.
- Pendências: aprovação da prévia; Lighthouse/Search Console e auditoria completa de acessibilidade não executados. ZIP administrativo segue fora do GitHub e commit de produção não identificado. Nada enviado à HostGator.
- Próxima ação única: responsável Nutricomp aprovar ou apontar ajustes nesta prévia antes de iniciar a Sprint 1.
- Entrega: commit nesta branch de handoff.

## Demonstração integrada | 27/11/2026

- Ordem única atendida com reaproveitamento da Sprint 0: home, gestão, cozinha e acompanhamento em `demo/`, sem backend de produção.
- [Entrega, links e roteiro de teste](NUTRICOMP_DEMO_INTEGRADA.md). Dados fictícios, alterações somente no navegador e nenhum envio de mensagens.
- Testes: `node --check`, `node test-demo.cjs` e fluxos no navegador: cadastro de receita, assistente/checkout local, quatro etapas da cozinha, aviso simulado e promoção de R$30 refletida na vitrine. Capturas reais desktop/mobile incluídas.
- Limites: autenticação, APIs, SQLite/SMTP e validação HostGator ainda não implementados/comprovados. Produção intacta. Não confundir a demonstração estática publicada com um painel operacional.
- Próxima única ação: aprovar ou ajustar a demonstração integrada antes do backend real.

- Prévia pública: https://nutricomp-demonstracao-2026.contato-ellobordados.chatgpt.site/ · publicação estática isolada via Sites, sem alterar o domínio oficial.


## 29/11/2026 — Refinamento visual com banco real enviado

Prévia HTTPS atualizada no mesmo endereço: https://nutricomp-demonstracao-2026.contato-ellobordados.chatgpt.site/

Inventariados 22 fotos e 7 vídeos dos dois ZIPs enviados. Três fotos reais selecionadas para destaque, galeria, combos e preparo. Referência visual aplicada com verde/creme/cobre, tipografia editorial, benefícios e escolha assistida antes dos preços. Mantidos 350 g e totais 510/380/220, frete à parte.

Testados 360/390/768/1440 px, ausência de rolagem lateral, menu móvel, carregamento da galeria, três combos e escolha assistida até resumo fictício sem envio. Testes automáticos de regras existentes passaram; console observado sem erros. [Captura computador](nutricomp-demo/real-desktop.jpg) · [Captura celular](nutricomp-demo/real-mobile.jpg). [Relatório e pendências](NUTRICOMP_REFINAMENTO_VISUAL_REAL.md).

Publicação da demonstração confirmada como succeeded; fonte Sites d3b1b52c5ba04e2c7c0347bec86749a6f1ae6ac1. HostGator/site oficial sem alteração. Painéis permanecem simulação local; autenticação, cinco papéis e troca de senha no primeiro acesso são requisitos futuros, sem credenciais criadas. Aguardando aprovação antes do backend real ou outra sprint.


## 29/11/2026 — Revisão da direção visual após avaliação do proprietário

A versão anterior foi considerada insuficiente pelo proprietário. A referência enviada passou a orientar proporções e composição: destaque mais baixo, título em três linhas, faixa de benefícios, quatro cartões de receitas, escolha assistida em três colunas com celular ilustrativo, etapas e combos. Implementação reaproveita os fluxos da Sprint 0; alterações em premium-home.mjs e demo/premium.css.

Direção adicional solicitada: associar a apresentação a comida natural, ervas, verduras e praticidade, incluindo marmitas transparentes e refeição aquecida no prato. A capa foi produzida com IA com base na foto real de proteína, purê e brócolis; a galeria conserva fotografias originais. O destaque identifica a imagem como apresentação com IA baseada no produto real. Não tratar como fotografia documental ou comprovação de ingredientes/composição de uma receita específica.

Preservados 350 g, preços 30×17=510, 20×19=380, 10×22=220, frete à parte, demonstração local e ausência de envios reais. Site oficial e HostGator sem alterações. [Desktop](nutricomp-demo/premium-desktop.jpg) · [Celular](nutricomp-demo/premium-mobile.jpg) · [Escolha assistida](nutricomp-demo/premium-assistente.jpg).

Verificação nesta revisão: 360, 390, 768 e 1440 px sem largura excedente; menu móvel abre/fecha; assistente abre; console sem erros observado; testes de regras test-demo.cjs passaram. O percurso completo até resumo fictício havia sido validado na entrega imediatamente anterior e seu código permanece preservado. Aprovação estética continua pendente; não iniciado backend real.


## 29/11/2026 — PR 1, contrato visual 95

Uma revisão coordenada da home com o pacote obrigatório 00–06, preservando operações. CTA com reflexo único e foco no catálogo; rotina mista/almoço+jantar; limite de duas unidades de frutos do mar, valor sob confirmação e solicitação sem cobrança. Evidências e PASS/FAIL: [relatório](nutricomp-visual-95/RELATORIO.md), [desktop 1440×900](nutricomp-visual-95/1440x900.jpg), [mobile390×844](nutricomp-visual-95/390x844.jpg), [comparação](nutricomp-visual-95/comparacao.html). Contraste AA completo pendente, vínculo foto/SKU não confirmado, aceite estético >=9,5 exclusivo do proprietário. Demonstração noindex; HostGator, domínio, gestão e cozinha sem alteração. Parada para aprovação, sem próxima sprint.


## 29/11/2026 — Fechamento visual restrito solicitado pelo proprietário

PR1: cartões uniformizados com mídia já produzida e identificada como ilustração; assistente alinhado ao formulário e imagem lateral da referência; tipografia e espaçamentos ajustados. Sem nova geração de imagem. Funções comerciais preservadas. [Relatório final](nutricomp-entrega-final/RELATORIO.md), [1440×900](nutricomp-entrega-final/1440x900.jpg), [390×844](nutricomp-entrega-final/390x844.jpg), [comparação](nutricomp-entrega-final/comparacao.html). Build e testes existentes passaram. Auditoria AA completa e vínculo foto/SKU pendentes. Sem autonota; aceite9,5 depende do proprietário. Nenhuma alteração na HostGator ou áreas operacionais. Parada para aprovação.
