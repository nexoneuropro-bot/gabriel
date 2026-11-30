# Revisão coordenada — contrato visual 95 — PR 1
Referência obrigatória: pacote NUTRICOMP_PACOTE_CODEX_VISUAL_95.zip, documentos 00–06 lidos. Sem pesquisa de novas referências. Continuação exclusiva de codex-nutricomp-demo-integrada-2026. A avaliação estética >=9,5/10 cabe somente ao proprietário: **pendente, sem autonota**.

## Evidências reais
[1440×900](1440x900.jpg) · [390×844](390x844.jpg) · [Página inteira desktop](home-completa.jpg) · [Comparação lado a lado](comparacao.html).
Capturas de navegador no ambiente isolado, dos mesmos arquivos demo publicados. Nenhuma imagem gerada por IA usada como screenshot.
Demonstração HTTPS: https://nutricomp-demonstracao-2026.contato-ellobordados.chatgpt.site/
A fonte da publicação deve usar o mesmo commit GitHub desta revisão; arquivo .openai/hosting.json declara apenas a demonstração Sites, saída dist copiada de demo. Não configura HostGator.

## Comparação com a mestra: cinco elementos
1. Mantidos verde/marfim/cobre, títulos serifados e interface legível; fontes locais de sistema, não novos serviços.
2. Hero mantém H1, dois CTAs e composição natural com embalagem transparente, prato, azeite e vegetais. **Diferença:** a imagem existente não é a mesma fotografia-conceito da mestra e está identificada como composição com IA.
3. Faixa de benefícios e quatro cartões seguem a hierarquia. **Diferença:** galeria usa fotografias reais já enviadas, sem vínculo SKU confirmado; iluminação e enquadramentos diferem da mestra.
4. Assistente tem rotina mista, almoço/jantar e 10/20/30. **Diferença:** foram excluídos café da manhã/lanche, números e alegações fictícias da imagem; não se copiava conteúdo operacional da referência.
5. Etapas, combos e vantagens preservam sequência e preços. **Diferença:** FAQ explícita, documentação da simulação e nenhuma chave PIX/QR como ação da home; essas diferenças atendem ao contrato.

## PASS/FAIL — ciclo de verificação
| Bloco | Resultado | Prova/limite |
|---|---|---|
| Visual técnico | PASS | Fotos com dimensão estável, H1 e dois CTAs na primeira tela 390×844 (CTAs terminam em ~576 e ~632 px); captura desktop real |
| Aceite visual >=9,5 | PENDENTE | Apenas o proprietário pode avaliar; nenhuma aprovação declarada |
| CTA | PASS | Clique abre catálogo, foco observado em titulo-menu, 24 ações de montagem; pseudo-elemento animationIterationCount=1; .55s/.8s e reduced-motion declarados |
| Mobile | PASS | Documento não ultrapassou 360,390,768,1440; menu abriu (aria-expanded=true) e fechou; tablet com duas colunas |
| Combos/frutos do mar | PASS | 10/20/30 = 220/380/510; 0→1→2 unidades; terceiro controle desativado; restante preservado; resumo 10 com 2 mar permaneceu R$220 base, sob cotação, sem R$50 por item |
| Assistente | PASS | Rotina mista + almoço e jantar +20; modal manteve combo20, sugestão com cinco receitas de4; montador preservado para edição |
| Formulário | PASS | Resumo com nome/WhatsApp fictícios e retirada sem endereço, CPF opcional; solicitação ficou no navegador; pagamento após aprovação, sem QR |
| SEO | PASS | lang pt-BR, title/description, um H1, H2, texto HTML e noindex,nofollow verificados |
| Contraste completo AA | FAIL | Primário usa #a9511e sobre branco com foco3px; não foi concluída auditoria completa de todos os elementos/estados |
| Build | PASS | node build-demo.mjs; node --check demo/core.js; node test-demo.cjs |

## Escopo e pendências
Gestão, cozinha, core operacional e backend sem alterações nesta revisão. Nenhuma mudança na HostGator/domínio oficial. Regras de frutos do mar foram ajustadas somente na projeção da vitrine: exemplos demonstrativos sob consulta; não é disponibilidade real garantida. Validação/autorização de produção continua fora desta sprint.
Bloqueantes: avaliação visual do proprietário, confirmação da correspondência das fotos com SKUs antes de publicação oficial e auditoria completa AA. O seletor de período orienta a rotina; não representa agenda de entrega. Sem cobrança no site.
A imagem adicional em geração antes do recebimento do contrato não foi incorporada à entrega. Sem nova rodada criativa após o contrato.
