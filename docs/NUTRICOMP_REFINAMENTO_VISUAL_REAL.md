# Refinamento visual e conteúdo real — 29/11/2026

Demonstração: https://nutricomp-demonstracao-2026.contato-ellobordados.chatgpt.site/

## Conteúdo recebido e seleção

Dois arquivos ZIP enviados pelo proprietário: WhatsApp Unknown 2026-11-29 at 19.31.39.zip e WhatsApp Unknown 2026-11-29 at 19.31.45.zip. Inventário: 22 fotografias JPEG e 7 vídeos MP4. Originais preservados; somente três fotografias selecionadas foram incorporadas à prévia, sem alterar digitalmente a comida ou a embalagem.

| Uso | Origem no ZIP | Arquivo da demonstração |
| --- | --- | --- |
| Destaque e galeria | 19.31.45 / WhatsApp Image 2026-11-26 at 16.44.30 (2).jpeg | media/marmita-real-destaque.jpeg |
| Galeria e combos | 19.31.39 / WhatsApp Image 2026-11-26 at 16.56.09.jpeg | media/marmitas-reais-mesa.jpeg |
| Sobre o preparo | 19.31.45 / WhatsApp Image 2026-11-26 at 16.45.24 (1).jpeg | media/preparo-real-legumes.jpeg |

As fotografias apresentam o produto real em embalagens transparentes. Não foram usadas bandejas pretas artificiais para representar a embalagem. As fotos dos combos são referências de apresentação: o número de embalagens fotografadas não representa o total do pacote. Nomes exatos de preparos dessas fotos ainda precisam ser confirmados pela equipe antes de associação individual a receitas. Os vídeos foram inventariados e não publicados nesta entrega.

## Direção de apresentação

Reaproveitada a Sprint 0 por meio de build-demo.mjs e refinar-home.mjs, sem reconstruir os fluxos. Verde profundo, creme, cobre e títulos editoriais seguem a imagem de referência. Abertura comunica praticidade, sabor e rotina, com duas ações claras e sem preço no destaque. Ordem: abertura, benefícios, galeria real, escolha assistida, etapas, combos e preços, catálogo, montagem, marca e dúvidas. Fotos servidas localmente na prévia.

350 g e preços preservados: 30 × R$ 17,00 = R$ 510,00; 20 × R$ 19,00 = R$ 380,00; 10 × R$ 22,00 = R$ 220,00. Frete à parte.

## Verificação realizada na URL HTTPS

- Viewports 360, 390, 768 e 1440 px: largura do documento não ultrapassou a viewport; composição observada em capturas.
- 390 px: menu abre e fecha; ações principais visíveis e sem sobreposição.
- Galeria: as duas fotografias carregam.
- Botões de 10, 20 e 30 atualizam montagem e totais de R$ 220,00, R$ 380,00 e R$ 510,00.
- Escolha assistida iniciada pelo novo painel, combo 30, sugestão de cinco receitas e revisão do pedido com nome fictício e retirada no local. Mensagem permaneceu no navegador; nenhum envio WhatsApp/e-mail.
- Console observado sem erros durante o percurso.
- test-demo.cjs: passou em centavos, vigência, desconto percentual, idempotência, bloqueio, confirmação, sequência da cozinha e separação financeira.

Capturas: [computador, 1440 px](nutricomp-demo/real-desktop.jpg) · [celular, 390 px](nutricomp-demo/real-mobile.jpg).

## Limites e próxima implementação

A demonstração continua usando localStorage. Não há login real, banco de dados, SMTP nem disparo WhatsApp. Nenhuma alteração na HostGator ou site oficial.

O texto anexo foi considerado especificação para a fase posterior: Administrador, Gestor, Atendimento, Cozinha e Logística; gestão de usuários restrita ao administrador em /gestao/usuarios/; administrador inicial com senha temporária forte entregue privadamente, troca obrigatória antes de rotas operacionais, hash seguro, autorização no servidor, sessões, CSRF, limitação de tentativas, auditoria e revogação. Isso não está implementado nesta prévia e não foi criada senha pública ou credencial reutilizável.

Pendências: aprovação visual, associação das fotos às receitas, eventual seleção/otimização dos vídeos; validar hospedagem antes do backend real. Teste de teclado/contraste completo não foi concluído nesta rodada. Fonte original da Sprint 0 e fluxo oficial preservados.
