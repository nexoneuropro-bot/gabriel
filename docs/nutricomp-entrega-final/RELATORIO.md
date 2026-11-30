# Entrega visual final — PR 1
Continuação do contrato visual95 e da solicitação do proprietário de restringir retrabalho/consumo.
Demonstração: https://nutricomp-demonstracao-2026.contato-ellobordados.chatgpt.site/
Fonte da publicação: o mesmo commit desta entrega na branch codex-nutricomp-demo-integrada-2026.

## Evidências reais
[Desktop1440×900](1440x900.jpg) · [Mobile390×844](390x844.jpg) · [Lado a lado](comparacao.html).
Arquivos JPEG conferidos fisicamente em1440×900 e390×844. Capturas do navegador, sem geração ou retoque da evidência.
As fotos de apresentação foram reaproveitadas de uma imagem já produzida nesta conversa; nenhuma geração nova nesta correção.

## Cinco pontos de comparação
| Elemento | Implementação entregue | Diferença declarada |
|---|---|---|
| Hero | H1 editorial, verde, comida no prato, marmitas transparentes, azeite/ervas/vegetais e dois CTAs | Composição existente adaptada ao produto, não a própria imagem mestra; indicação de IA |
| Galeria | Quatro cartões com mesma proporção4:3, luz e enquadramento, fundo creme e detalhe da marca | Apresentações ilustrativas com IA, indicadas em texto; não vinculadas a SKUs |
| Assistente | Texto à esquerda, controles no centro e comida na lateral; rotina mista, almoço/jantar,10/20/30 | Sem café/lanche ou alegações não confirmadas da imagem-conceito |
| Etapas e combos | Quatro ícones, sequência de solicitação/validação humana e preços unitários/totais preservados | Sem falso selo de popularidade; quantidades da foto não representam pacote |
| Rodapé/FAQ | FAQ legível, contato de demonstração e transparência sobre simulação | Sem chavePIX/QR como ação de pagamento; CNPJ somente identificação comercial |

## PASS/FAIL
- PASS — build-demo.mjs, node --check presentation.js e test-demo.cjs.
- PASS — viewport390 sem rolagem horizontal; botões principais terminam em aproximadamente512 e568px na captura final, dentro de844px.
- PASS — dimensões físicas das duas evidências; desktop sem largura excedente observado.
- PASS — preços30/20/10 permanecem510/380/220 e350g; regras do CTA, catálogo, frutos do mar até2, assistente e formulário da revisão anterior foram preservadas, sem alterações nesta correção de apresentação.
- PASS — noindex, título/descrição e sem cobrança; core.js, gestão, cozinha e backend preservados.
- FAIL/PENDENTE — auditoria de contraste AA de todos os estados não concluída; não declarar conformidade completa.
- PENDENTE — nota mínima9,5/10 depende exclusivamente da avaliação do proprietário. Sem autonota ou declaração de aprovação.

## Limites
Imagens ilustrativas não comprovam ingredientes nem disponibilidade. Confirmar com a cozinha o vínculo entre fotografia e receita antes da publicação oficial. Site oficial, HostGator e domínio sem alteração.
A correção final limita-se a premium-home.mjs, premium.css, HTML gerado, uma mídia reaproveitada e evidências/documentação. Não foi iniciada outra sprint.
