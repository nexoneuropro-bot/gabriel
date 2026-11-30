'use strict';

(function () {
  const D = window.NutricompDemo;
  const pageRole = document.body.dataset.role; // 'equipe' | 'cozinha' | 'cliente'
  const base = pageRole === 'cliente' ? '../../' : '../';

  let activeStaffRole = 'administrador'; // 'administrador' | 'gestor' | 'atendimento' | 'logistica'
  let view = location.hash.slice(1) || 'visao';

  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dateFmt = (s) =>
    s ? new Date(s).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }) : '—';
  const norm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(D.STORAGE_KEY));
      if (s && s.version === 3 && Array.isArray(s.orders) && Array.isArray(s.catalog)) return s;
    } catch {}
    const init = D.initial(window.NC_CATALOG);
    save(init);
    return init;
  }

  function save(s) {
    try {
      localStorage.setItem(D.STORAGE_KEY, JSON.stringify(s));
    } catch {}
  }

  function badge(text, kind = '') {
    return `<span class="badge${kind ? ' ' + kind : ''}">${esc(text)}</span>`;
  }

  function itemList(o) {
    return `
      <ul class="items">
        ${(o.items || [])
          .map(
            (i) => `
          <li>
            <img src="${base}media/reais/F01_02.webp" alt="Foto real ilustrativa de marmita 350 g" loading="lazy">
            <span><small>Cód. ${esc(i.code)}</small><br>${esc(i.name)}</span>
            <b>${i.qty} × 350 g</b>
          </li>
        `
          )
          .join('')}
      </ul>
    `;
  }

  function timelineList(events) {
    return `<ol>${(events || [])
      .map((e) => `<li><strong>${esc(e.text)}</strong><br><span class="muted">${esc(dateFmt(e.at))} · ${esc(e.actor)}</span></li>`)
      .join('')}</ol>`;
  }

  function renderRouteBlock(proj, order, role) {
    if (!D.canSeeRoute(role)) return '';
    if (order.delivery === 'retirada') {
      return `
        <div class="route-box">
          <h4>Modalidade: Retirada no local</h4>
          <p class="muted" style="margin:0">Conforme regra operacional, pedidos para retirada não geram rota Google Maps.</p>
        </div>
      `;
    }

    const r = proj.internalRoute;
    const canEdit = D.ROLES[role].canEditAddress && !D.isOrderDispatched(order);

    const editForm = canEdit
      ? `
        <details style="margin-top:10px">
          <summary>Editar endereço de entrega (regenera rota privada)</summary>
          <form class="editAddressForm" data-id="${esc(order.id)}" style="margin-top:10px">
            <div class="form-grid">
              <label>Rua / Avenida *<input name="street" required value="${esc(order.address?.street || '')}"></label>
              <label>Número *<input name="number" required value="${esc(order.address?.number || '')}"></label>
              <label>Bairro *<input name="neighborhood" required value="${esc(order.address?.neighborhood || '')}"></label>
              <label>Cidade *<input name="city" required value="${esc(order.address?.city || 'São Paulo')}"></label>
              <label>UF *<input name="uf" required maxlength="2" value="${esc(order.address?.uf || 'SP')}"></label>
              <label>CEP *<input name="cep" required maxlength="9" value="${esc(order.address?.cep || '')}"></label>
              <label>Complemento<input name="complement" value="${esc(order.address?.complement || '')}"></label>
              <label>Referência<input name="reference" value="${esc(order.address?.reference || '')}"></label>
            </div>
            <button type="submit">Salvar endereço e atualizar rota</button>
          </form>
        </details>
      `
      : '';

    if (!r || !r.url) {
      return `
        <div class="route-box is-pending">
          <h4>Rota pendente de endereço</h4>
          <p style="margin:0;font-size:13px">Complete logradouro, número, bairro, cidade, UF e CEP (e confirme o endereço de saída em Configurações) para gerar o link privado Google Maps.</p>
          ${editForm}
        </div>
      `;
    }

    return `
      <div class="route-box" data-private-route="true">
        <h4>Rota Google Maps privada (exclusiva do painel interno)</h4>
        <p class="muted" style="margin:0"><strong>Origem fixa Nutricomp:</strong> ${esc(r.originSnapshot)}<br><strong>Destino do pedido:</strong> ${esc(r.destinationSnapshot)}</p>
        <code class="route-url">${esc(r.url)}</code>
        <div class="actions" style="margin-top:6px">
          <a class="button copper" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">Abrir rota no Google Maps</a>
          <button type="button" class="secondary" data-act="copy-route" data-id="${esc(order.id)}">Copiar link</button>
        </div>
        ${
          (order.routeHistory || []).length > 1
            ? `<details><summary>Histórico de origem/destino (${order.routeHistory.length})</summary><ol>${order.routeHistory
                .map((h) => `<li>${esc(dateFmt(h.at))} · ${esc(h.actor)} — ${esc(h.reason)}<br><small>${esc(h.originSnapshot)} → ${esc(h.destinationSnapshot)}</small></li>`)
                .join('')}</ol></details>`
            : ''
        }
        ${editForm}
      </div>
    `;
  }

  function renderInternalWhatsAppBlock(proj, order) {
    if (!proj.internalMessage) return '';
    return `
      <div class="internal-msg-box">
        <strong>Mensagem operacional PRIVADA para WhatsApp da equipe</strong>
        <p class="muted" style="margin:4px 0">Gerada somente no painel interno (nunca via wa.me pré-preenchido no navegador do cliente). Sem CPF do cliente.</p>
        <pre>${esc(proj.internalMessage)}</pre>
        <button type="button" class="secondary" data-act="copy-internal-msg" data-id="${esc(order.id)}">Copiar mensagem operacional interna</button>
      </div>
    `;
  }

  function renderOrderCard(order, state, role) {
    const proj = D.projectOrderForRole(order, role, state);
    const perms = D.ROLES[role];
    const blocked = D.available(state, order.items);
    const hasReplacement = state.catalog.some((d) => d.active && !d.quote && d.group !== 'mar');

    return `
      <article class="card" data-order-id="${esc(order.id)}">
        <header>
          <div>
            <span class="eyebrow">${esc(order.id)} · ${esc(order.name)} · ${esc(order.phone || 'Sem telefone')}</span>
            <h3>${order.orderType === 'avulsa' ? `Avulsas (${order.combo} marmitas de 350 g)` : `Combo de ${order.combo} marmitas de 350 g`}</h3>
          </div>
          <div>
            ${badge(order.commercial === 'solicitacao' ? 'Aguardando aprovação' : order.commercial, order.commercial === 'solicitacao' ? 'warn' : order.commercial === 'cancelado' ? 'danger' : '')}
            ${order.hasSeafood ? badge('Frutos do mar: valor sob confirmação', 'warn') : ''}
          </div>
        </header>

        <div class="facts">
          ${perms.canSeeFinancial ? `<div>Valor-base<b>${D.formatMoney(order.total)} · frete à parte</b></div>` : ''}
          ${perms.canSeeFinancial ? `<div>Pagamento<b>${esc(order.financial)} (manual pós-aprovação)</b></div>` : ''}
          <div>Cozinha<b>${esc(D.STEPS[order.kitchen])}</b></div>
          <div>Logística<b>${esc(order.logistics)}</b></div>
          <div>Modalidade<b>${order.delivery === 'retirada' ? 'Retirada no local' : 'Entrega (10h às 18h ou agendamento prévio)'}</b></div>
          <div>Endereço<b>${esc(D.formatDisplayAddress(order.address, order.delivery))}</b></div>
        </div>

        ${order.promotion && perms.canSeeFinancial ? `<p class="notice">Campanha aplicada no snapshot do pedido: <strong>${esc(order.promotion)}</strong> (-${D.formatMoney(order.discount)}).</p>` : ''}
        ${order.notes ? `<p class="muted"><strong>Observações:</strong> ${esc(order.notes)}</p>` : ''}
        ${itemList(order)}

        ${
          blocked.length
            ? `<p class="notice">Prato indisponível: ${blocked.map((i) => esc(i.name)).join(', ')}. Substitua antes de confirmar.${
                order.commercial === 'solicitacao' && perms.canConfirmOrder && hasReplacement
                  ? ` <button type="button" class="secondary" data-act="replace" data-id="${esc(order.id)}">Substituir indisponíveis</button>`
                  : ''
              }</p>`
            : ''
        }

        ${renderRouteBlock(proj, order, role)}
        ${renderInternalWhatsAppBlock(proj, order)}

        <div class="actions">
          ${perms.canConfirmOrder && order.commercial === 'solicitacao' ? `<button type="button" data-act="confirm" data-id="${esc(order.id)}" ${blocked.length ? 'disabled' : ''}>Confirmar pedido e liberar cozinha</button>` : ''}
          ${perms.canSeeFinancial && order.commercial === 'confirmado' && order.financial === 'pendente' ? `<button type="button" class="copper" data-act="payment" data-id="${esc(order.id)}">Registrar pagamento manual (PIX CNPJ)</button>` : ''}
          ${perms.canConfirmOrder && order.commercial !== 'cancelado' ? `<button type="button" class="danger" data-act="cancel" data-id="${esc(order.id)}">Cancelar com motivo</button>` : ''}
          <a class="button secondary" href="${base}pedido/acompanhar/index.html?token=${encodeURIComponent(order.trackingToken)}">Ver acompanhamento (visão cliente)</a>
        </div>

        <details>
          <summary>Histórico e auditoria do pedido (${(order.events || []).length})</summary>
          ${timelineList(order.events)}
        </details>
      </article>
    `;
  }

  function renderLogisticsView(state, role) {
    const deliveryOrders = state.orders.filter((o) => o.commercial !== 'cancelado');
    return `
      <p class="notice">
        <strong>Painel de Entregas e Logística (${esc(D.ROLES[role].label)}):</strong>
        ${role === 'logistica' ? 'Papel restrito — exibe apenas dados de entrega, agendamento e rota Google Maps privada, sem valores financeiros ou configurações.' : 'Acompanhamento completo de agendamento, saída para entrega, conclusão e rotas privadas.'}
      </p>
      ${deliveryOrders
        .map((order) => {
          const proj = D.projectOrderForRole(order, role, state);
          const readyToSchedule = order.commercial === 'confirmado' && order.kitchen === 4 && (order.logistics === 'aguardando agendamento' || order.logistics === 'aguardando retirada');
          return `
            <article class="card">
              <header>
                <div>
                  <span class="eyebrow">${esc(order.id)} · ${esc(order.name)} · ${esc(order.phone || 'Sem telefone')}</span>
                  <h3>${order.delivery === 'retirada' ? 'Retirada no local' : 'Entrega'} · ${order.combo} marmitas de 350 g</h3>
                </div>
                ${badge(order.logistics, order.logistics.includes('aguardando') ? 'warn' : '')}
              </header>
              <div class="facts">
                <div>Cozinha<b>${esc(D.STEPS[order.kitchen])}</b></div>
                <div>Endereço<b>${esc(D.formatDisplayAddress(order.address, order.delivery))}</b></div>
                <div>Agendamento<b>${order.scheduled ? esc(dateFmt(order.scheduled)) : 'Pendente'}</b></div>
              </div>
              ${renderRouteBlock(proj, order, role)}
              ${renderInternalWhatsAppBlock(proj, order)}
              <div class="actions">
                ${
                  readyToSchedule
                    ? `<form class="scheduleForm" data-id="${esc(order.id)}" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                        <input type="datetime-local" name="date" required style="width:auto">
                        <button type="submit">Confirmar agendamento</button>
                       </form>`
                    : ''
                }
                ${order.delivery === 'entrega' && order.logistics === 'agendado' ? `<button type="button" class="copper" data-act="dispatch" data-id="${esc(order.id)}">Registrar saída para entrega</button>` : ''}
                ${(order.delivery === 'entrega' && order.logistics === 'saiu para entrega') || (order.delivery === 'retirada' && (order.logistics === 'aguardando retirada' || order.logistics === 'agendado')) ? `<button type="button" data-act="conclude" data-id="${esc(order.id)}">Confirmar ${order.delivery === 'retirada' ? 'retirada' : 'entrega'} concluída</button>` : ''}
              </div>
            </article>
          `;
        })
        .join('')}
    `;
  }

  function renderSettingsView(state, role) {
    if (!D.ROLES[role].canEditSettings) {
      return `<article class="card"><h2>Acesso restrito ao Administrador</h2><p class="notice">Somente o papel <strong>Administrador</strong> pode visualizar ou alterar o endereço de saída da Nutricomp e as configurações administrativas.</p></article>`;
    }
    const o = state.settings.originAddress || {};
    return `
      <div class="grid">
        <article class="card">
          <span class="eyebrow">Logística privada · Google Maps URLs</span>
          <h2>Endereço de saída da Nutricomp</h2>
          <p class="muted">Usado exclusivamente como ponto de <strong>origem fixa</strong> das rotas Google Maps privadas no painel interno e na mensagem operacional da equipe. Nunca exposto ao cliente nem à cozinha.</p>
          <form id="originAddressForm">
            <div class="form-grid">
              <label class="span-2">Logradouro *<input name="street" required value="${esc(o.street || '')}"></label>
              <label>Número *<input name="number" required value="${esc(o.number || '')}"></label>
              <label>Bairro *<input name="neighborhood" required value="${esc(o.neighborhood || '')}"></label>
              <label>Cidade *<input name="city" required value="${esc(o.city || 'São Paulo')}"></label>
              <label>UF *<input name="uf" required maxlength="2" value="${esc(o.uf || 'SP')}"></label>
              <label>CEP *<input name="cep" required maxlength="9" value="${esc(o.cep || '')}"></label>
              <label>País *<input name="country" required value="${esc(o.country || 'Brasil')}"></label>
            </div>
            <p class="muted">Ao salvar, todas as rotas de pedidos de entrega ainda não despachados são regeneradas automaticamente com registro em auditoria.</p>
            <button type="submit">Salvar endereço de saída e regenerar rotas</button>
          </form>
        </article>

        <article class="card">
          <span class="eyebrow">Política comercial e operacional</span>
          <h2>Parâmetros atuais</h2>
          <div class="facts" style="grid-template-columns:1fr">
            <div>Origem ativa para rotas<b>${esc(D.formatCleanRouteAddress(o) || 'Não configurada')}</b></div>
            <div>Última atualização<b>${esc(dateFmt(o.updatedAt))} por ${esc(o.updatedBy || 'administrador')}</b></div>
            <div>Horário combinado de entregas<b>${esc(state.settings.deliveryHours || '10h às 18h')}</b></div>
            <div>Chave PIX pós-aprovação (referência interna)<b>CNPJ ${esc(state.settings.pixCnpjInfo)} (confirmar titularidade bancária antes de orientar)</b></div>
          </div>
          <h3>Registro de auditoria recente</h3>
          <ol>${(state.auditLog || [])
            .slice(0, 8)
            .map((a) => `<li><strong>${esc(a.action)}</strong> — ${esc(a.details)}<br><span class="muted">${esc(dateFmt(a.at))} · ${esc(a.actor)} (${esc(a.role)})</span></li>`)
            .join('')}</ol>
        </article>
      </div>
    `;
  }

  function renderUsersView(state, role) {
    if (!D.ROLES[role].canManageUsers) {
      return `<article class="card"><h2>Acesso restrito ao Administrador</h2><p class="notice">O cadastro de funcionários e permissões individuais é exclusivo do papel <strong>Administrador</strong>.</p></article>`;
    }
    return `
      <div class="grid">
        <section>
          <h2>Funcionários cadastrados (contas individuais)</h2>
          <p class="muted">Na versão de produção, não haverá login compartilhado e o administrador inicial exigirá troca de senha temporária forte no primeiro acesso.</p>
          ${(state.users || [])
            .map(
              (u) => `
            <article class="card">
              <header>
                <div>
                  <span class="eyebrow">@${esc(u.username)} · ${esc(D.ROLES[u.role]?.label || u.role)}</span>
                  <h3>${esc(u.name)}</h3>
                </div>
                ${badge(u.active ? 'Ativo' : 'Suspenso', u.active ? '' : 'danger')}
              </header>
              ${u.mustChangePassword ? `<p class="notice">${esc(u.passwordNotice || 'Troca de senha obrigatória no próximo acesso (simulação).')}</p>` : ''}
              <p class="muted">Rota Google Maps privada: <strong>${D.canSeeRoute(u.role) ? 'Autorizado' : 'Bloqueado'}</strong></p>
              <div class="actions">
                ${u.username !== 'administrador' ? `<button type="button" class="secondary" data-act="toggle-user" data-id="${esc(u.id)}">${u.active ? 'Suspender acesso' : 'Reativar acesso'}</button>` : ''}
                <button type="button" class="secondary" data-act="reset-user" data-id="${esc(u.id)}">Forçar redefinição de senha (demo)</button>
              </div>
            </article>
          `
            )
            .join('')}
        </section>

        <article class="card">
          <h2>Cadastrar funcionário (demonstração)</h2>
          <form id="userForm">
            <label>Nome completo *<input name="name" required placeholder="Ex.: Fernanda Lima"></label>
            <label>Usuário individual *<input name="username" required pattern="[a-z0-9._-]{3,24}" placeholder="fernanda.atendimento"></label>
            <label>Papel / Permissões *
              <select name="role">
                <option value="gestor">Gestor (comercial, cardápio, clientes, entregas, rota)</option>
                <option value="atendimento">Atendimento (solicitações, confirmação, cobrança manual, rota)</option>
                <option value="logistica">Logística (somente entregas e rota privada)</option>
                <option value="cozinha">Cozinha (somente produção, SEM contatos/endereço/rota/finanças)</option>
                <option value="administrador">Administrador (acesso total e configurações)</option>
              </select>
            </label>
            <button type="submit">Criar conta individual na demonstração</button>
          </form>
        </article>
      </div>
    `;
  }

  function renderManagement(state) {
    const role = activeStaffRole;
    const perms = D.ROLES[role];
    const allTabs = [
      { id: 'visao', label: 'Visão geral', show: perms.canSeeOrders },
      { id: 'pedidos', label: 'Pedidos', show: perms.canSeeOrders },
      { id: 'entregas', label: 'Entregas e Rotas', show: perms.canManageLogistics },
      { id: 'cardapio', label: 'Cardápio', show: perms.canManageCatalog },
      { id: 'promocoes', label: 'Promoções', show: perms.canManagePromos },
      { id: 'clientes', label: 'Clientes', show: perms.canSeeClients },
      { id: 'producao', label: 'Produção', show: perms.canSeeOrders },
      { id: 'usuarios', label: 'Usuários', show: perms.canManageUsers },
      { id: 'configuracoes', label: 'Configurações', show: perms.canEditSettings }
    ].filter((t) => t.show);

    if (!allTabs.some((t) => t.id === view)) {
      view = allTabs[0].id;
    }

    const roleBar = document.getElementById('roleBar');
    if (roleBar) {
      roleBar.innerHTML = `
        <strong>Simular papel de acesso:</strong>
        ${['administrador', 'gestor', 'atendimento', 'logistica']
          .map(
            (r) =>
              `<button type="button" class="${r === role ? '' : 'secondary'}" data-switch-role="${r}" aria-pressed="${r === role}">${esc(D.ROLES[r].label)}</button>`
          )
          .join('')}
        <span class="muted">Cozinha e Cliente possuem rotas próprias sem acesso à rota Google Maps.</span>
      `;
    }

    document.getElementById('tabs').innerHTML = allTabs
      .map((t) => `<button type="button" class="${t.id === view ? '' : 'secondary'}" data-view="${t.id}" aria-pressed="${t.id === view}">${esc(t.label)}</button>`)
      .join('');

    const titles = {
      visao: 'Painel de Gestão Nutricomp',
      pedidos: 'Solicitações e Pedidos',
      entregas: 'Logística e Rotas Privadas',
      cardapio: 'Cardápio e Disponibilidade',
      promocoes: 'Campanhas e Promoções',
      clientes: 'Histórico de Clientes',
      producao: 'Mapa de Produção',
      usuarios: 'Funcionários e Permissões',
      configuracoes: 'Configurações Administrativas'
    };
    document.getElementById('pageTitle').textContent = titles[view] || 'Gestão Nutricomp';

    const content = document.getElementById('content');
    if (view === 'visao') {
      const pending = state.orders.filter((o) => o.commercial === 'solicitacao');
      const confirmed = state.orders.filter((o) => o.commercial === 'confirmado');
      const deliveries = state.orders.filter((o) => o.delivery === 'entrega' && o.commercial !== 'cancelado');
      const readyRoutes = deliveries.filter((o) => o.internalRoute && o.internalRoute.url);
      content.innerHTML = `
        <div class="metrics">
          <div class="metric"><span>Aguardando aprovação</span><b>${pending.length}</b></div>
          <div class="metric"><span>Pedidos confirmados</span><b>${confirmed.length}</b></div>
          <div class="metric"><span>Marmitas confirmadas (350 g)</span><b>${confirmed.reduce((n, o) => n + o.combo, 0)}</b></div>
          <div class="metric"><span>Rotas privadas prontas</span><b>${readyRoutes.length} / ${deliveries.length}</b></div>
        </div>
        <h2>Pedidos recentes</h2>
        ${state.orders.slice(0, 3).map((o) => renderOrderCard(o, state, role)).join('')}
      `;
    } else if (view === 'pedidos') {
      content.innerHTML = `
        <label>Pesquisar por protocolo ou nome<input id="orderSearch" placeholder="Ex.: NC-7K4P9Q ou Mariana" autocomplete="off"></label>
        <div id="ordersList">${state.orders.map((o) => `<div data-search="${esc(norm(o.id + ' ' + o.name))}">${renderOrderCard(o, state, role)}</div>`).join('')}</div>
      `;
    } else if (view === 'entregas') {
      content.innerHTML = renderLogisticsView(state, role);
    } else if (view === 'cardapio') {
      content.innerHTML = `
        <div class="grid">
          <section>
            <h2>Receitas cadastradas (${state.catalog.length})</h2>
            ${state.catalog
              .map(
                (d) => `
              <article class="card">
                <header>
                  <div>
                    <span class="eyebrow">Cód. ${esc(d.code)} · ${esc(d.group)}</span>
                    <h3>${esc(d.name)}</h3>
                  </div>
                  ${badge(d.active ? 'Ativo' : 'Indisponível', d.active ? '' : 'warn')}
                </header>
                ${d.quote ? '<p class="muted">Item sob consulta direta com a equipe.</p>' : `<button type="button" class="secondary" data-act="toggle-dish" data-id="${esc(d.code)}">${d.active ? 'Marcar indisponível' : 'Reativar receita'}</button>`}
              </article>
            `
              )
              .join('')}
          </section>
          <article class="card">
            <h2>Adicionar receita demonstrativa</h2>
            <p class="muted">A alteração reflete imediatamente na vitrine deste navegador.</p>
            <form id="dishForm">
              <label>Código único *<input name="code" required maxlength="20" pattern="[A-Za-z0-9.-]+"></label>
              <label>Nome do prato *<input name="name" required maxlength="120"></label>
              <label>Categoria *
                <select name="group">
                  <option value="frango">Frango</option>
                  <option value="bovina">Bovina</option>
                  <option value="mar">Frutos do mar (limite 2 por combo)</option>
                  <option value="vegetariano">Vegetariano</option>
                </select>
              </label>
              <button type="submit">Adicionar ao cardápio</button>
            </form>
          </article>
        </div>
      `;
    } else if (view === 'promocoes') {
      content.innerHTML = `
        <div class="grid">
          <section>
            <h2>Campanhas registradas</h2>
            ${
              state.promotions.length
                ? state.promotions
                    .map(
                      (p) => `
                  <article class="card">
                    <h3>${esc(p.title)}</h3>
                    <p>Combo ${p.combo} · Base ${D.formatMoney(D.BASE[p.combo])}</p>
                    <p class="muted">${esc(dateFmt(p.start))} até ${esc(dateFmt(p.end))}</p>
                    ${badge(p.active ? 'Ativa / Agendada' : 'Pausada', p.active ? '' : 'warn')}
                    <div class="actions"><button type="button" class="secondary" data-act="toggle-promo" data-id="${esc(p.id)}">${p.active ? 'Pausar' : 'Ativar'}</button></div>
                  </article>
                `
                    )
                    .join('')
                : '<p class="muted">Nenhuma campanha ativa. Preços-base preservados (30×R$17, 20×R$19, 10×R$22).</p>'
            }
          </section>
          <article class="card">
            <h2>Criar campanha promocional</h2>
            <form id="promoForm">
              <label>Nome da campanha *<input name="title" required maxlength="100" placeholder="Ex.: Semana do Combo 30"></label>
              <label>Combo *
                <select name="combo">
                  <option value="30">Combo 30 (R$ 510,00)</option>
                  <option value="20">Combo 20 (R$ 380,00)</option>
                  <option value="10">Combo 10 (R$ 220,00)</option>
                </select>
              </label>
              <div class="form-grid">
                <label>Tipo<select name="type"><option value="fixed">Desconto em R$</option><option value="percent">Desconto em %</option></select></label>
                <label>Valor *<input name="value" required placeholder="30,00"></label>
                <label>Início *<input name="start" type="datetime-local" required></label>
                <label>Fim *<input name="end" type="datetime-local" required></label>
              </div>
              <button type="submit">Salvar promoção na demonstração</button>
            </form>
          </article>
        </div>
      `;
    } else if (view === 'clientes') {
      const names = [...new Set(state.orders.map((o) => o.name))];
      content.innerHTML = names
        .map((name) => {
          const os = state.orders.filter((o) => o.name === name);
          const conf = os.filter((o) => o.commercial === 'confirmado');
          const counts = {};
          conf.forEach((o) => o.items.forEach((i) => (counts[i.name] = (counts[i.name] || 0) + i.qty)));
          return `
            <article class="card">
              <header><h3>${esc(name)}</h3>${badge(conf.length > 1 ? 'Recorrente' : 'Cliente demo')}</header>
              <p>${conf.length} pedido(s) confirmado(s) · ${conf.reduce((n, o) => n + o.combo, 0)} marmitas de 350 g</p>
              <p class="muted">Pratos mais pedidos: ${Object.entries(counts).map(([k, v]) => `${esc(k)} (${v})`).join('; ') || 'Nenhuma compra confirmada ainda.'}</p>
              <p class="muted">Marketing WhatsApp: ${os[0].marketing ? 'Autorizado (fictício)' : 'Não solicitado'}</p>
            </article>
          `;
        })
        .join('');
    } else if (view === 'producao') {
      const queue = state.orders.filter((o) => o.commercial === 'confirmado' && o.kitchen < 4);
      const counts = {};
      queue.forEach((o) => o.items.forEach((i) => (counts[i.name] = (counts[i.name] || 0) + i.qty)));
      content.innerHTML = `
        <article class="card">
          <h2>Soma por prato na fila de produção</h2>
          <p class="muted">Considera exclusivamente pedidos confirmados ainda na cozinha.</p>
          <ul>${Object.entries(counts).map(([k, v]) => `<li><strong>${v} × 350 g</strong> — ${esc(k)}</li>`).join('') || '<li>Nenhum prato pendente na fila de produção.</li>'}</ul>
          <a class="button" href="${base}cozinha/index.html">Abrir Portal da Cozinha</a>
        </article>
      `;
    } else if (view === 'usuarios') {
      content.innerHTML = renderUsersView(state, role);
    } else if (view === 'configuracoes') {
      content.innerHTML = renderSettingsView(state, role);
    }
  }

  function renderKitchen(state) {
    const q = norm(document.getElementById('kitchenSearch')?.value || '');
    const filter = document.getElementById('kitchenFilter')?.value || 'all';
    const confirmed = state.orders
      .filter((o) => o.commercial === 'confirmado')
      .map((o) => D.projectOrderForRole(o, 'cozinha', state)) // STRICTLY strips address, route, phone, financials!
      .filter((o) => norm(o.id + ' ' + o.firstName).includes(q) && (filter === 'all' || String(o.kitchen) === filter));

    const nextLabels = ['Marcar como recebido', 'Iniciar preparação', 'Liberar pedido', 'Enviar para agendamento'];
    document.getElementById('content').innerHTML =
      confirmed
        .map(
          (o) => `
        <article class="card">
          <header>
            <div>
              <span class="eyebrow">${esc(o.id)} · ${esc(o.firstName)}</span>
              <h2>${o.combo} marmitas · 350 g</h2>
            </div>
            ${badge(D.STEPS[o.kitchen], o.kitchen === 0 ? 'warn' : '')}
          </header>
          <p class="muted">Acesso restrito de produção: sem contatos completos, sem endereço, sem rota Google Maps e sem dados financeiros.</p>
          ${itemList(o)}
          <div class="actions">
            ${
              o.kitchen < 4
                ? `<button type="button" data-act="kitchen-advance" data-id="${esc(o.id)}" data-version="${o.kitchen}">${nextLabels[o.kitchen]}</button>`
                : `<p class="notice" style="margin:0">Encaminhado para agendamento. A entrega e logística são conduzidas pela equipe interna.</p>`
            }
          </div>
          <details><summary>Histórico de produção</summary>${timelineList(o.events)}</details>
        </article>
      `
        )
        .join('') || '<article class="card"><p>Nenhum pedido confirmado encontrado para a cozinha.</p></article>';
  }

  function renderClientTracking(state) {
    const params = new URLSearchParams(location.search);
    const token = params.get('token');
    const fallbackId = params.get('id');
    const rawOrder = token
      ? state.orders.find((o) => o.trackingToken === token)
      : fallbackId
        ? state.orders.find((o) => o.id === fallbackId)
        : state.orders[0];

    if (!rawOrder) {
      document.getElementById('content').innerHTML = `<article class="card"><h2>Solicitação não encontrada</h2><p>Use um link privado gerado na demonstração.</p></article>`;
      return;
    }

    // STRICTLY project as cliente: ZERO route URL, ZERO origin address, ZERO internal message!
    const o = D.projectOrderForRole(rawOrder, 'cliente', state);
    const stepIndex =
      o.logistics === 'concluído'
        ? 4
        : o.kitchen >= 4
          ? 3
          : o.kitchen >= 2
            ? 2
            : o.commercial === 'confirmado'
              ? 1
              : 0;
    const stages = ['Solicitação recebida', 'Confirmado pela equipe', 'Em preparação', 'Pronto / Agendamento', 'Concluído'];

    document.getElementById('content').innerHTML = `
      <article class="card">
        <header>
          <div>
            <span class="eyebrow">Protocolo ${esc(o.id)} · Token privado demonstrativo</span>
            <h2>${o.combo} marmitas de 350 g</h2>
          </div>
          ${badge(stages[stepIndex])}
        </header>

        <div class="progress-steps" aria-label="Etapas do pedido">
          ${stages.map((label, idx) => `<div class="progress-step${idx <= stepIndex ? ' is-done' : ''}">${idx + 1}. ${esc(label)}</div>`).join('')}
        </div>

        <p class="notice">
          ${o.scheduled ? `Agendamento combinado: <strong>${esc(dateFmt(o.scheduled))}</strong>.` : 'Disponibilidade, frete e horário de entrega/retirada são confirmados pela equipe. Pagamento somente após aprovação comercial.'}
        </p>

        ${itemList(o)}

        <h3>Atualizações do seu pedido</h3>
        ${timelineList(o.events)}

        <p class="muted" style="margin-top:16px">
          Na operação real, este acompanhamento exige token aleatório privado revogável com validade (código curto nunca autentica).
          Rotas operacionais internas não são exibidas nesta página.
        </p>

        <div class="actions">
          ${state.orders
            .map(
              (ex) =>
                `<a class="button secondary" href="?token=${encodeURIComponent(ex.trackingToken)}">Ver exemplo ${esc(ex.id)}</a>`
            )
            .join('')}
        </div>
      </article>
    `;
  }

  function render() {
    const state = load();
    document.getElementById('demoNav').innerHTML = nav(base);
    document.querySelectorAll('.demo-switch a').forEach((a) => {
      if (
        (pageRole === 'equipe' && a.href.includes('gestao')) ||
        (pageRole === 'cozinha' && a.href.includes('cozinha')) ||
        (pageRole === 'cliente' && a.href.includes('acompanhar'))
      ) {
        a.setAttribute('aria-current', 'page');
      }
    });

    if (pageRole === 'equipe') renderManagement(state);
    else if (pageRole === 'cozinha') renderKitchen(state);
    else renderClientTracking(state);

    const upd = document.getElementById('updated');
    if (upd) {
      upd.textContent =
        'Demonstração local · atualizada às ' +
        new Date().toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
    }
  }

  document.addEventListener('click', (e) => {
    const roleBtn = e.target.closest('[data-switch-role]');
    if (roleBtn) {
      activeStaffRole = roleBtn.dataset.switchRole;
      render();
      message(`Papel ativo na simulação: ${D.ROLES[activeStaffRole].label}.`);
      return;
    }

    const tabBtn = e.target.closest('[data-view]');
    if (tabBtn) {
      view = tabBtn.dataset.view;
      location.hash = view;
      render();
      return;
    }

    const actBtn = e.target.closest('[data-act]');
    if (!actBtn) return;

    const state = load();
    const act = actBtn.dataset.act;
    const id = actBtn.dataset.id;
    const order = state.orders.find((o) => o.id === id);

    try {
      if (act === 'copy-route') {
        if (!order?.internalRoute?.url) throw Error('Rota ainda pendente de endereço.');
        copyText(order.internalRoute.url, 'Link privado da rota Google Maps copiado.');
        return;
      }
      if (act === 'copy-internal-msg') {
        const msg = D.buildInternalTeamMessage(order, state, activeStaffRole);
        copyText(msg, 'Mensagem operacional interna copiada (para envio privado da equipe).');
        return;
      }
      if (act === 'confirm') {
        D.confirm(state, id, D.ROLES[activeStaffRole].label);
      } else if (act === 'replace') {
        const replacement = state.catalog.find((d) => d.active && !d.quote && d.group !== 'mar');
        if (!replacement) throw Error('Sem prato elegível para substituição.');
        order.items = order.items.map((i) =>
          D.available(state, [i]).length ? { code: replacement.code, name: replacement.name, qty: i.qty } : i
        );
        D.event(order, 'Pratos indisponíveis substituídos para revisão.', D.ROLES[activeStaffRole].label, false);
      } else if (act === 'cancel') {
        const reason = prompt('Motivo do cancelamento (demonstração):');
        if (!reason || !reason.trim()) return;
        order.commercial = 'cancelado';
        D.event(order, 'Cancelado: ' + reason.trim().slice(0, 240), D.ROLES[activeStaffRole].label, false);
      } else if (act === 'payment') {
        order.financial = 'confirmado';
        D.event(order, 'Pagamento registrado manualmente pela equipe após aprovação comercial.', D.ROLES[activeStaffRole].label, false);
      } else if (act === 'dispatch') {
        D.updateLogistics(state, id, 'saiu para entrega', activeStaffRole, D.ROLES[activeStaffRole].label);
      } else if (act === 'conclude') {
        D.updateLogistics(state, id, 'concluído', activeStaffRole, D.ROLES[activeStaffRole].label);
      } else if (act === 'kitchen-advance') {
        if (order.kitchen !== Number(actBtn.dataset.version)) throw Error('A fila mudou. Atualize antes de avançar.');
        D.advance(state, id, 'Cozinha demo');
      } else if (act === 'toggle-dish') {
        const d = state.catalog.find((x) => x.code === id);
        if (d) d.active = !d.active;
      } else if (act === 'toggle-promo') {
        const p = state.promotions.find((x) => x.id === id);
        if (p) p.active = !p.active;
      } else if (act === 'toggle-user') {
        const u = state.users.find((x) => x.id === id);
        if (u && u.username !== 'administrador') {
          u.active = !u.active;
          D.addAudit(state, 'administrador', 'administrador', 'USER_STATUS', `Usuário @${u.username} -> ${u.active ? 'ativo' : 'suspenso'}`);
        }
      } else if (act === 'reset-user') {
        const u = state.users.find((x) => x.id === id);
        if (u) {
          u.mustChangePassword = true;
          u.passwordNotice = 'Redefinição solicitada (demo): em produção, uma nova senha temporária forte seria entregue em canal privado.';
          D.addAudit(state, 'administrador', 'administrador', 'USER_RESET', `Redefinição de senha sinalizada para @${u.username}`);
        }
      }
      save(state);
      render();
      message('Alteração salva nesta demonstração local do navegador.');
    } catch (err) {
      message(err.message);
    }
  });

  document.addEventListener('submit', (e) => {
    e.preventDefault();
    const state = load();
    const f = new FormData(e.target);
    try {
      if (e.target.id === 'originAddressForm') {
        const res = D.updateOriginAddress(state, activeStaffRole, 'administrador', {
          street: f.get('street'),
          number: f.get('number'),
          neighborhood: f.get('neighborhood'),
          city: f.get('city'),
          uf: f.get('uf'),
          cep: f.get('cep'),
          country: f.get('country')
        });
        save(state);
        render();
        message(`Endereço de saída atualizado (${res.origin}). ${res.updatedCount} rota(s) de pedidos não despachados atualizada(s).`);
        return;
      }

      if (e.target.matches('.editAddressForm')) {
        const orderId = e.target.dataset.id;
        D.updateOrderAddress(state, orderId, activeStaffRole, D.ROLES[activeStaffRole].label, {
          street: f.get('street'),
          number: f.get('number'),
          neighborhood: f.get('neighborhood'),
          city: f.get('city'),
          uf: f.get('uf'),
          cep: f.get('cep'),
          complement: f.get('complement'),
          reference: f.get('reference'),
          country: 'Brasil'
        });
        save(state);
        render();
        message(`Endereço do pedido ${orderId} atualizado e rota privada recalculada.`);
        return;
      }

      if (e.target.matches('.scheduleForm')) {
        const orderId = e.target.dataset.id;
        const iso = new Date(f.get('date') + ':00-03:00').toISOString();
        D.updateLogistics(state, orderId, 'agendado', activeStaffRole, D.ROLES[activeStaffRole].label, iso);
      } else if (e.target.id === 'dishForm') {
        const c = String(f.get('code') || '').trim();
        const name = String(f.get('name') || '').trim();
        if (!/^[A-Za-z0-9.-]{1,20}$/.test(c) || state.catalog.some((d) => d.code === c) || name.length < 3) {
          throw Error('Informe código único válido e nome com pelo menos 3 caracteres.');
        }
        state.catalog.push({ code: c, name, group: String(f.get('group')), active: true });
      } else if (e.target.id === 'promoForm') {
        const p = {
          title: String(f.get('title') || '').trim(),
          combo: Number(f.get('combo')),
          type: String(f.get('type')),
          value: D.cents(f.get('value')),
          start: new Date(f.get('start') + ':00-03:00').toISOString(),
          end: new Date(f.get('end') + ':00-03:00').toISOString()
        };
        D.promo(state, p);
      } else if (e.target.id === 'userForm') {
        const username = String(f.get('username') || '').trim().toLowerCase();
        const name = String(f.get('name') || '').trim();
        const role = String(f.get('role'));
        if (state.users.some((u) => u.username === username)) throw Error('Já existe um funcionário com esse usuário.');
        state.users.push({
          id: 'u-' + Date.now(),
          username,
          name,
          role,
          active: true,
          mustChangePassword: true,
          passwordNotice: 'Conta criada (demo): exigirá troca de senha forte no primeiro acesso em produção.',
          createdAt: new Date().toISOString()
        });
        D.addAudit(state, 'administrador', 'administrador', 'USER_CREATE', `Criado @${username} com papel ${role}`);
      } else {
        return;
      }

      save(state);
      render();
      message('Alteração salva nesta demonstração local.');
    } catch (err) {
      message(err.message);
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target.id === 'orderSearch') {
      const q = norm(e.target.value);
      document.querySelectorAll('[data-search]').forEach((el) => {
        el.hidden = !el.dataset.search.includes(q);
      });
    }
    if (e.target.id === 'kitchenSearch') renderKitchen(load());
  });

  document.addEventListener('change', (e) => {
    if (e.target.id === 'kitchenFilter') renderKitchen(load());
  });

  window.addEventListener('storage', render);
  render();
})();
