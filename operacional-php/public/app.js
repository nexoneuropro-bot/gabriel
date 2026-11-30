'use strict';

(function () {
  const D = window.NutricompDemo;
  const $ = (id) => document.getElementById(id);

  const GROUP_LABELS = {
    bovina: 'Proteína bovina',
    frango: 'Proteína de frango',
    suina: 'Proteína suína · preparo confirmado pela cozinha',
    mar: 'Frutos do mar · até 2 por combo (valor sob confirmação)',
    vegetariano: 'Vegetariano'
  };

  // These are editorial illustrations, never a claim that the photographed dish
  // is the exact recipe. Keep a consistent preparation family in every preview.
  function phoneThumb(dish) {
    if (/almôndega/i.test(dish.name)) return 'media/receita-almondegas-massa-160.webp';
    if (/panqueca/i.test(dish.name)) return 'media/receita-molho-caseiro-160.webp';
    if (dish.group === 'mar') return 'media/receita-peixe-referencia-160.webp';
    if (dish.group === 'frango') return 'media/receita-frango-referencia-160.webp';
    if (dish.group === 'bovina') return 'media/receita-patinho-referencia-160.webp';
    return 'media/receita-proteina-arroz-160.webp';
  }

  const state = {
    mode: 30, // 30 | 20 | 10 | 'avulsa'
    selected: {},
    filter: 'todos',
    goalSummary: 'Seleção manual',
    routines: new Set(['trabalho', 'corridos']),
    meal: 'Almoço e jantar',
    pref: 'equilibrada',
    assistQty: 30,
    draftSuggestion: {}
  };

  let lastFocus = null;
  let catalogMounted = false;
  const CART_KEY = D.STORAGE_KEY + ':cart';

  function restoreCart() {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_KEY));
      if (!saved || ![10, 20, 30, 'avulsa'].includes(saved.mode)) return;
      const store = loadStore();
      state.mode = saved.mode;
      state.selected = {};
      let remaining = saved.mode === 'avulsa' ? 9 : saved.mode;
      let seafood = saved.mode === 'avulsa' ? 9 : D.MAX_SEAFOOD_PER_COMBO;
      for (const [code, value] of Object.entries(saved.selected || {})) {
        const dish = store.catalog.find(d => d.code === code && d.active);
        if (!dish || !Number.isSafeInteger(value) || value <= 0) continue;
        const qty = Math.min(value, remaining, dish.group === 'mar' ? seafood : remaining);
        if (qty > 0) state.selected[code] = qty;
        remaining -= qty;
        if (dish.group === 'mar') seafood -= qty;
      }
      state.goalSummary = typeof saved.goalSummary === 'string' ? saved.goalSummary.slice(0, 180) : 'Seleção manual';
    } catch {}
  }

  function persistCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify({ mode: state.mode, selected: state.selected, goalSummary: state.goalSummary }));
    } catch {}
  }

  function formatWhatsAppMask(raw) {
    let d = D.cleanDigits(raw);
    if (d.length > 11 && d.startsWith('55')) d = d.slice(2);
    d = d.slice(0, 11);
    if (!d) return '';
    if (d.length <= 2) return `(${d}`;
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  }

  function validateBrazilianWhatsApp(raw) {
    const digits = D.cleanDigits(raw).replace(/^55(?=\d{10,11}$)/, '');
    if (!/^\d{10,11}$/.test(digits)) {
      return { ok: false, message: 'Informe um WhatsApp com DDD válido (10 ou 11 dígitos), por exemplo (11) 99999-9999.' };
    }
    const ddd = Number(digits.slice(0, 2));
    if (ddd < 11 || ddd > 99 || digits[0] === '0' || digits[1] === '0') {
      return { ok: false, message: 'Informe um DDD brasileiro válido (entre 11 e 99) junto ao número do WhatsApp.' };
    }
    if (/^(\d)\1{9,10}$/.test(digits) || /^(\d)\1{7,8}$/.test(digits.slice(2))) {
      return { ok: false, message: 'Digite um número de WhatsApp real para receber as atualizações do pedido.' };
    }
    if (digits.length === 11 && digits[2] !== '9') {
      return { ok: false, message: 'Para celulares com 11 dígitos, o número após o DDD deve começar com 9 (ex.: (11) 99999-9999).' };
    }
    const formatted =
      digits.length === 11
        ? `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
        : `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return { ok: true, digits, formatted };
  }

  function loadStore() {
    if (window.NC_OPERATIONAL) return {version:3, catalog:window.NC_OPERATIONAL.catalog, promotions:window.NC_OPERATIONAL.promotions, orders:[]};
    try {
      const raw = JSON.parse(localStorage.getItem(D.STORAGE_KEY));
      if (raw && raw.version === 3 && Array.isArray(raw.catalog) && Array.isArray(raw.orders)) {
        return raw;
      }
    } catch {}
    const init = D.initial(window.NC_CATALOG);
    try {
      localStorage.setItem(D.STORAGE_KEY, JSON.stringify(init));
    } catch {}
    return init;
  }

  function saveStore(store) {
    try {
      localStorage.setItem(D.STORAGE_KEY, JSON.stringify(store));
    } catch {}
  }

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function getSelectedItems(store) {
    return store.catalog
      .filter((d) => (state.selected[d.code] || 0) > 0)
      .map((d) => ({ code: d.code, name: d.name, group: d.group, qty: state.selected[d.code] }));
  }

  function totalSelected() {
    return Object.values(state.selected).reduce((a, b) => a + b, 0);
  }

  function currentSeafoodQty(store) {
    return D.seafoodCount(getSelectedItems(store), store.catalog);
  }

  function currentTotalCents(store) {
    if (state.mode === 'avulsa') {
      return D.calculateAvulsasTotal(getSelectedItems(store), store.catalog);
    }
    return D.offer(store, state.mode).total;
  }

  function isSelectionReady(store) {
    const qty = totalSelected();
    if (state.mode === 'avulsa') return qty >= 1 && qty <= 9;
    return qty === state.mode && currentSeafoodQty(store) <= D.MAX_SEAFOOD_PER_COMBO;
  }

  function syncComboPrices(store) {
    for (const q of [30, 20, 10]) {
      const p = D.offer(store, q);
      const unitEl = document.querySelector(`[data-unit-price="${q}"]`);
      const totalEl = document.querySelector(`[data-total-price="${q}"]`);
      const promoEl = document.querySelector(`[data-promo-note="${q}"]`);
      const modeSub = document.querySelector(`[data-mode-sub="${q}"]`);
      if (unitEl) unitEl.textContent = D.formatMoney(p.total / q);
      if (totalEl) totalEl.textContent = D.formatMoney(p.total);
      if (promoEl) {
        if (p.promotion) {
          promoEl.hidden = false;
          promoEl.textContent = `${p.promotion} (-${D.formatMoney(p.discount)})`;
        } else {
          promoEl.hidden = true;
          promoEl.textContent = '';
        }
      }
      if (modeSub) {
        modeSub.textContent = `${D.formatMoney(p.total / q)} un. · Total ${D.formatMoney(p.total)}`;
      }
    }
  }

  function renderBuilder(forceGrid = true) {
    const store = loadStore();
    persistCart();
    syncComboPrices(store);

    const qty = totalSelected();
    const fishQty = currentSeafoodQty(store);
    const badge = $('headerCartBadge');
    if (badge) badge.textContent = String(qty);
    const cartSr = $('headerCartSr');
    if (cartSr) cartSr.textContent = `Ver minha seleção de marmitas (${qty} selecionada${qty === 1 ? '' : 's'})`;

    document.querySelectorAll('[data-mode]').forEach((btn) => {
      const val = btn.dataset.mode === 'avulsa' ? 'avulsa' : Number(btn.dataset.mode);
      btn.setAttribute('aria-pressed', String(val === state.mode));
    });

    const isAvulsa = state.mode === 'avulsa';
    const target = isAvulsa ? 9 : state.mode;
    const pct = isAvulsa ? Math.min(100, (qty / 9) * 100) : Math.min(100, (qty / target) * 100);
    $('builderProgress').style.width = `${pct}%`;

    const seafoodPill = $('seafoodPill');
    if (isAvulsa) {
      $('builderTitle').textContent = `Avulsas · ${qty} de 1 a 9 marmitas selecionadas`;
      seafoodPill.textContent = `Frutos do mar avulsos: ${fishQty} un. (R$ 50,00 cada)`;
      seafoodPill.classList.remove('is-max');
      $('builderHint').textContent =
        qty === 0
          ? 'Escolha de 1 a 9 marmitas avulsas de 350 g (tradicional R$ 25,00 · frutos do mar R$ 50,00).'
          : qty >= 9
            ? 'Limite de 9 avulsas atingido. Para 10 ou mais marmitas, escolha um combo com economia.'
            : `${qty} avulsa(s) selecionada(s). Você já pode enviar sua solicitação ou adicionar até 9 unidades.`;
    } else {
      const remaining = Math.max(0, target - qty);
      $('builderTitle').textContent = `Combo ${target} · ${qty} de ${target} marmitas selecionadas`;
      seafoodPill.textContent = `Frutos do mar no combo: ${fishQty} de ${D.MAX_SEAFOOD_PER_COMBO}`;
      seafoodPill.classList.toggle('is-max', fishQty >= D.MAX_SEAFOOD_PER_COMBO);
      $('builderHint').textContent =
        remaining === 0
          ? 'Combo completo! Clique em “Revisar e solicitar” para informar seus dados de entrega ou retirada.'
          : `Faltam ${remaining} marmita${remaining === 1 ? '' : 's'} de 350 g para fechar o combo de ${target}.`;
    }

    const totalCents = currentTotalCents(store);
    $('builderPrice').textContent = D.formatMoney(totalCents);
    $('builderPriceNote').textContent =
      fishQty > 0 && !isAvulsa
        ? 'Valor-base sem frete · frutos do mar sob confirmação'
        : 'Valor-base sem frete (confirmado pela equipe)';

    $('openCheckoutBtn').disabled = !isSelectionReady(store);

    if (!forceGrid && !catalogMounted) return;
    catalogMounted = true;

    const query = ($('menuSearch').value || '').trim().toLocaleLowerCase('pt-BR');
    const dishes = store.catalog.filter((d) => {
      const matchGroup = state.filter === 'todos' || d.group === state.filter;
      const matchQuery =
        !query ||
        d.name.toLocaleLowerCase('pt-BR').includes(query) ||
        d.code.toLocaleLowerCase('pt-BR').includes(query);
      return matchGroup && matchQuery;
    });

    const grid = $('dishGrid');
    if (!dishes.length) {
      grid.innerHTML = '<p style="grid-column:1/-1;color:var(--ink-soft)">Nenhuma receita encontrada com esse filtro. Experimente outra palavra-chave.</p>';
      return;
    }

    const limitReached = isAvulsa ? qty >= 9 : qty >= target;

    grid.innerHTML = dishes
      .map((d) => {
        const val = state.selected[d.code] || 0;
        const unavailable = !d.active;
        const fishBlocked = !isAvulsa && d.group === 'mar' && fishQty >= D.MAX_SEAFOOD_PER_COMBO;
        const plusDisabled = unavailable || limitReached || fishBlocked;
        const priceHint =
          isAvulsa && !unavailable
            ? d.group === 'mar'
              ? ' · R$ 50,00 avulsa'
              : ' · R$ 25,00 avulsa'
            : '';
        const statusHint = !d.active
          ? 'Temporariamente indisponível'
          : fishBlocked
            ? 'Limite de 2 frutos do mar por combo atingido'
            : `${GROUP_LABELS[d.group] || d.group}${priceHint}`;

        return `
          <article class="dish-card${val > 0 ? ' is-selected' : ''}${unavailable ? ' is-disabled' : ''}">
            <div class="dish-meta">
              <span class="dish-code${d.group === 'mar' ? ' is-mar' : ''}">Cód. ${esc(d.code)}</span>
              <strong>${esc(d.name)}</strong>
              <small>${esc(statusHint)}</small>
            </div>
            <div class="stepper">
              <button type="button" data-step="-1" data-code="${esc(d.code)}" aria-label="Remover uma unidade de ${esc(d.name)}" ${val === 0 ? 'disabled' : ''}>−</button>
              <output aria-label="Quantidade de ${esc(d.name)}">${val}</output>
              <button type="button" data-step="1" data-code="${esc(d.code)}" aria-label="Adicionar uma unidade de ${esc(d.name)}" ${plusDisabled ? 'disabled' : ''}>+</button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function adjustDish(code, delta) {
    const store = loadStore();
    const dish = store.catalog.find((d) => d.code === code);
    if (!dish || !dish.active) return;

    const current = state.selected[code] || 0;
    const next = current + delta;
    if (next < 0) return;

    const isAvulsa = state.mode === 'avulsa';
    const maxTotal = isAvulsa ? 9 : state.mode;
    if (delta > 0 && totalSelected() >= maxTotal) return;
    if (delta > 0 && !isAvulsa && dish.group === 'mar' && currentSeafoodQty(store) >= D.MAX_SEAFOOD_PER_COMBO) return;

    if (next === 0) delete state.selected[code];
    else state.selected[code] = next;

    renderBuilder();
  }

  function switchMode(newMode, scrollToCatalog = false) {
    const store = loadStore();
    state.mode = newMode === 'avulsa' ? 'avulsa' : Number(newMode);
    const maxAllowed = state.mode === 'avulsa' ? 9 : state.mode;
    let total = totalSelected();
    if (total > maxAllowed) {
      const codes = Object.keys(state.selected).reverse();
      for (const c of codes) {
        while (total > maxAllowed && state.selected[c] > 0) {
          state.selected[c]--;
          total--;
          if (state.selected[c] === 0) delete state.selected[c];
        }
      }
    }
    if (state.mode !== 'avulsa') {
      let fish = currentSeafoodQty(store);
      if (fish > D.MAX_SEAFOOD_PER_COMBO) {
        for (const d of store.catalog.filter((x) => x.group === 'mar')) {
          while (fish > D.MAX_SEAFOOD_PER_COMBO && (state.selected[d.code] || 0) > 0) {
            state.selected[d.code]--;
            fish--;
            if (state.selected[d.code] === 0) delete state.selected[d.code];
          }
        }
      }
    }
    renderBuilder();
    if (scrollToCatalog) {
      const target = $('cardapioTitle');
      target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      target.focus({ preventScroll: true });
    }
  }

  /* ==================== ASSISTENTE + PRÉVIA DINÂMICA NO CELULAR ==================== */
  function buildAssistantSuggestion(store) {
    const qty = state.assistQty;
    const includeSeafood = $('assistIncludeSeafood').checked;
    const activeTraditional = store.catalog.filter((d) => d.active && d.group !== 'mar');
    const activeSeafood = store.catalog.filter((d) => d.active && d.group === 'mar');
    // Culinary variety only: no estimates of macros or clinical suitability.
    // Every selected routine contributes, including a mixed work/home routine.
    const preferences = {
      proteinas: ['14.1', '4.1', '11', '8', '14', '4', '8.1'],
      leve: ['2', '2.1', '15', '9.1', '14', '14.1'],
      vegetariano: ['12', '2', '4', '11', '14.1'],
      equilibrada: ['2', '4', '11', '14.1', '15', '1', '16', '18.1']
    };
    const routines = {
      trabalho: ['8.1', '4', '2', '14.1', '11', '8'],
      casa: ['1', '16', '9', '2.1', '18.1', '14'],
      treino: ['14.1', '4.1', '11', '8', '14', '8.1'],
      corridos: ['9.1', '16.1', '14', '15', '1.1', '10.1']
    };
    const meals = {
      'Almoço': ['11', '2', '8', '4', '14.1', '2.1'],
      'Jantar': ['16', '9.1', '15', '18.1', '14', '1'],
      'Almoço e jantar': ['2', '16', '11', '9', '14.1', '15']
    };
    function rankBonus(code, list, strength) {
      const index = list.indexOf(code);
      return index < 0 ? 0 : strength * (list.length - index) / list.length;
    }
    function score(dish) {
      let value = 10 + rankBonus(dish.code, preferences[state.pref] || preferences.equilibrada, 24);
      value += rankBonus(dish.code, meals[state.meal] || meals['Almoço e jantar'], 22);
      for (const routine of state.routines) value += rankBonus(dish.code, routines[routine] || [], 30);
      return value;
    }
    const chosenTraditional = activeTraditional
      .map((dish) => ({ code: dish.code, score: score(dish) }))
      .sort((a, b) => b.score - a.score || a.code.localeCompare(b.code, 'pt-BR'))
      .slice(0, qty >= 20 ? 5 : 4);
    const mix = {};
    let remaining = qty;

    if (includeSeafood && activeSeafood.length) {
      const fishTotal = Math.min(D.MAX_SEAFOOD_PER_COMBO, activeSeafood.length >= 2 ? 2 : 1, remaining);
      for (let i = 0; i < fishTotal; i++) {
        const dish = activeSeafood[i % activeSeafood.length];
        mix[dish.code] = (mix[dish.code] || 0) + 1;
        remaining--;
      }
    }

    if (chosenTraditional.length && remaining > 0) {
      const weightTotal = chosenTraditional.reduce((sum, dish) => sum + dish.score, 0);
      const shares = chosenTraditional.map((dish) => {
        const exact = remaining * dish.score / weightTotal;
        return { ...dish, qty: Math.floor(exact), remainder: exact - Math.floor(exact) };
      });
      let extra = remaining - shares.reduce((sum, dish) => sum + dish.qty, 0);
      const remainderOrder = shares.slice().sort((a, b) => b.remainder - a.remainder || b.score - a.score);
      for (const dish of remainderOrder) {
        if (extra-- > 0) dish.qty++;
      }
      for (const dish of shares) if (dish.qty > 0) mix[dish.code] = dish.qty;
    }

    return mix;
  }

  function renderPhonePreview() {
    const store = loadStore();
    const mix = buildAssistantSuggestion(store);
    const badge = $('phoneQtyBadge');
    const list = $('phoneLiveList');
    if (!badge || !list) return;

    badge.textContent = `Combo de ${state.assistQty} marmitas`;
    const entries = Object.entries(mix);
    list.innerHTML = entries
      .map(([code, q]) => {
        const dish = store.catalog.find((d) => d.code === code);
        if (!dish) return '';
        return `
          <div class="phone-item">
            <img src="${phoneThumb(dish)}" alt="Imagem ilustrativa de apresentação" width="44" height="36" loading="lazy" decoding="async">
            <div>
              <strong>${esc(dish.name)}</strong>
              <small>${q} unidade${q === 1 ? '' : 's'} · 350 g</small>
            </div>
          </div>
        `;
      })
      .join('');
    const foot = document.querySelector('.phone-foot');
    if (foot) {
      const days = state.meal === 'Almoço e jantar' ? state.assistQty / 2 : state.assistQty;
      foot.textContent = `${state.assistQty} refeições · ${days} dias com ${state.meal.toLocaleLowerCase('pt-BR')}. Imagens ilustrativas. Você pode editar cada prato.`;
    }
  }

  function renderSuggestionModal() {
    const store = loadStore();
    const qty = state.assistQty;
    const total = Object.values(state.draftSuggestion).reduce((a, b) => a + b, 0);
    const fishItems = Object.entries(state.draftSuggestion).map(([code, q]) => ({ code, qty: q }));
    const fishQty = D.seafoodCount(fishItems, store.catalog);

    const routineNames = { trabalho: 'Trabalho', casa: 'Em casa', treino: 'Treino', corridos: 'Dias corridos' };
    const routineList = [...state.routines].map((r) => routineNames[r] || r).join(' + ') || 'Rotina mista';

    $('suggestionSubtitle').textContent = `Rotina: ${routineList} · Refeições: ${state.meal} · Combo de ${qty} marmitas de 350 g.`;
    $('suggestionMetaNote').innerHTML =
      `<strong>Seleção totalmente editável:</strong> ajuste quantidades abaixo (${total} de ${qty} selecionadas). ` +
      (fishQty > 0
        ? `Contém ${fishQty} unidade(s) de frutos do mar (limite de 2 por combo; valor final confirmado pela equipe).`
        : `Você também pode incluir até 2 frutos do mar no cardápio principal.`);

    const activePool = store.catalog.filter((d) => d.active);
    const shownCodes = new Set(Object.keys(state.draftSuggestion));
    const displayDishes = [
      ...activePool.filter((d) => shownCodes.has(d.code)),
      ...activePool.filter((d) => !shownCodes.has(d.code)).slice(0, 4)
    ];

    $('suggestionRows').innerHTML = displayDishes
      .map((d) => {
        const val = state.draftSuggestion[d.code] || 0;
        const fishBlocked = d.group === 'mar' && fishQty >= D.MAX_SEAFOOD_PER_COMBO;
        return `
          <div class="suggestion-row">
            <div>
              <strong>[${esc(d.code)}] ${esc(d.name)}</strong>
              <small>${esc(GROUP_LABELS[d.group] || d.group)}</small>
            </div>
            <div class="stepper">
              <button type="button" data-draft-step="-1" data-code="${esc(d.code)}" aria-label="Diminuir ${esc(d.name)}" ${val === 0 ? 'disabled' : ''}>−</button>
              <output>${val}</output>
              <button type="button" data-draft-step="1" data-code="${esc(d.code)}" aria-label="Aumentar ${esc(d.name)}" ${total >= qty || fishBlocked ? 'disabled' : ''}>+</button>
            </div>
          </div>
        `;
      })
      .join('');

    const valid = total === qty && fishQty <= D.MAX_SEAFOOD_PER_COMBO;
    $('suggestionValidation').textContent = valid
      ? ''
      : total < qty
        ? `Adicione mais ${qty - total} marmita(s) para fechar o combo de ${qty}.`
        : 'Revise as quantidades selecionadas.';
    $('applyToCatalogBtn').disabled = total === 0;
    $('applyAndCheckoutBtn').disabled = !valid;
  }

  function openModal(id) {
    const el = $(id);
    const active = document.activeElement;
    // A suggestion can be replaced immediately by checkout. In that case the
    // active control still belongs to the just-closed suggestion: retain its
    // original trigger instead of trying to return to a hidden control later.
    const previousOverlay = active?.closest('.overlay');
    if (!previousOverlay || previousOverlay.classList.contains('is-open')) lastFocus = active;
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    const closeBtn = el.querySelector('.modal-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeModal(id) {
    const el = $(id);
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    if (!document.querySelector('.overlay.is-open')) document.body.style.overflow = '';
    const returnFocus = lastFocus;
    // editorial.js releases background/catalog inertness in a MutationObserver.
    // Wait until that has run, and never move focus away from a newer dialog.
    requestAnimationFrame(() => {
      if (document.querySelector('.overlay.is-open')) return;
      if (returnFocus && document.contains(returnFocus) && returnFocus.getClientRects().length && !returnFocus.closest('[inert]')) {
        returnFocus.focus({ preventScroll: true });
      } else {
        const catalog = $('cardapio');
        const fallback = catalog && !catalog.hidden ? $('cardapioTitle') : $('ctaVerCardapio');
        fallback?.focus({ preventScroll: true });
      }
    });
  }

  /* ==================== CHECKOUT / SOLICITAÇÃO SIMPLIFICADA ==================== */
  function validCPF(input) {
    if (/[A-Za-z]/.test(String(input))) return false;
    const v = D.cleanDigits(input);
    if (v.length !== 11 || /^(\d)\1{10}$/.test(v)) return false;
    for (let i = 9; i < 11; i++) {
      let sum = 0;
      for (let j = 0; j < i; j++) sum += (v.charCodeAt(j) - 48) * (i + 1 - j);
      let d = (sum * 10) % 11;
      if (d === 10) d = 0;
      if (d !== v.charCodeAt(i) - 48) return false;
    }
    return true;
  }

  function validCNPJ(input) {
    const v = String(input || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (!/^[0-9A-Z]{12}\d{2}$/.test(v) || /^(\d)\1{13}$/.test(v)) return false;
    const calc = (n) => {
      const weights = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
      const sum = weights.reduce((t, w, i) => t + (v.charCodeAt(i) - 48) * w, 0);
      const r = sum % 11;
      return r < 2 ? 0 : 11 - r;
    };
    return calc(12) === Number(v[12]) && calc(13) === Number(v[13]);
  }

  function openCheckout() {
    const store = loadStore();
    if (!isSelectionReady(store)) return;
    const items = getSelectedItems(store);
    const totalCents = currentTotalCents(store);
    const fishQty = currentSeafoodQty(store);
    const isAvulsa = state.mode === 'avulsa';
    const listText = items.map((i) => `${i.qty}× ${i.name}`).join(' · ');

    $('checkoutSummary').innerHTML = `
      <strong>${isAvulsa ? `Pedido avulso (${totalSelected()} marmitas de 350 g)` : `Combo de ${state.mode} marmitas de 350 g`}</strong>
      <div class="summary-price">${D.formatMoney(totalCents)} <small style="font-size:12px;font-weight:500">valor-base, frete à parte</small></div>
      <p>${esc(listText)}</p>
      ${fishQty > 0 && !isAvulsa ? '<p><strong>Atenção:</strong> inclui ' + fishQty + ' unidade(s) de frutos do mar — o valor final no combo depende de confirmação da equipe.</p>' : ''}
    `;

    $('checkoutError').textContent = '';
    $('orderResultBox').hidden = true;
    $('checkoutForm').hidden = false;
    openModal('checkoutModal');
  }

  function syncDeliveryPanel() {
    const val = document.querySelector('input[name="deliveryType"]:checked')?.value || 'entrega';
    const wantHidden = val !== 'entrega';
    const el = $('deliveryAddressFields');
    if (el && el.hidden !== wantHidden) el.hidden = wantHidden;
  }

  async function lookupCep() {
    const cep = D.cleanDigits($('addrCep').value);
    const status = $('cepStatus');
    if (cep.length !== 8) {
      status.textContent = 'Digite os 8 dígitos do CEP para consultar.';
      return;
    }
    status.textContent = 'Consultando CEP...';
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw Error('Falha na consulta');
      const data = await res.json();
      if (data.erro) {
        status.textContent = 'CEP não encontrado. Preencha o endereço manualmente.';
        return;
      }
      if (data.logradouro) $('addrStreet').value = data.logradouro;
      if (data.bairro) $('addrNeighborhood').value = data.bairro;
      if (data.localidade) $('addrCity').value = data.localidade;
      if (data.uf) $('addrUf').value = data.uf;
      status.textContent = 'Endereço preenchido. Complete o número e revise os campos.';
      $('addrNumber').focus();
    } catch {
      status.textContent = 'Não foi possível consultar agora. Preencha os campos manualmente.';
    }
  }

  let requestKey = null, requestSignature = null, submitting = false;
  async function handleCheckoutSubmit(e) {
    e.preventDefault();
    const store = loadStore();
    const err = $('checkoutError');
    err.textContent = '';

    const items = getSelectedItems(store);
    const blocked = D.available(store, items);
    if (blocked.length) {
      err.innerHTML = '';
      err.append(
        document.createTextNode(
          `A receita "${blocked[0].name}" ficou indisponível no painel. Deseja substituir preservando o restante da seleção? `
        )
      );
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-dark';
      btn.style.marginTop = '8px';
      btn.textContent = 'Substituir prato indisponível e revisar';
      btn.onclick = () => {
        const replacement = store.catalog.find((d) => d.active && d.group !== 'mar');
        if (!replacement) {
          err.textContent = 'Sem prato elegível para troca automática. Revise o cardápio.';
          return;
        }
        for (const b of blocked) {
          const q = state.selected[b.code] || 0;
          delete state.selected[b.code];
          state.selected[replacement.code] = (state.selected[replacement.code] || 0) + q;
        }
        renderBuilder();
        openCheckout();
        $('checkoutError').textContent = 'Prato substituído automaticamente. Revise a composição antes de enviar.';
      };
      err.append(btn);
      btn.focus();
      return;
    }

    const name = $('customerName').value.trim();
    const waCheck = validateBrazilianWhatsApp($('customerPhone').value);
    const phoneDigits = waCheck.digits || '';
    const email = $('customerEmail').value.trim();
    const doc = $('customerDoc').value.trim();
    const delivery = document.querySelector('input[name="deliveryType"]:checked')?.value || 'entrega';
    const preferredDate = $('preferredDate').value.trim();
    const notes = $('orderNotes').value.trim();
    const marketing = $('marketingOptin').checked;

    if (name.length < 2) {
      err.textContent = 'Informe seu nome completo ou razão social.';
      $('customerName').focus();
      return;
    }
    if (!waCheck.ok) {
      err.textContent = waCheck.message;
      $('customerPhone').focus();
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      err.textContent = 'Confira o formato do e-mail ou deixe em branco.';
      $('customerEmail').focus();
      return;
    }
    if (doc && !validCPF(doc) && !validCNPJ(doc)) {
      err.textContent = 'CPF/CNPJ inválido. Corrija ou deixe em branco (campo opcional).';
      $('customerDoc').focus();
      return;
    }

    let address = null;
    if (delivery === 'entrega') {
      address = {
        cep: D.formatCep($('addrCep').value),
        street: $('addrStreet').value.trim(),
        number: $('addrNumber').value.trim(),
        complement: $('addrComplement').value.trim(),
        neighborhood: $('addrNeighborhood').value.trim(),
        city: $('addrCity').value.trim(),
        uf: $('addrUf').value.trim().toUpperCase(),
        country: 'Brasil',
        reference: $('addrReference').value.trim()
      };
      if (!D.isCompleteAddress(address)) {
        err.textContent = 'Para entrega, preencha CEP (8 dígitos), rua, número, bairro, cidade e UF.';
        $('addrCep').focus();
        return;
      }
    }

    if (!$('privacyAccept').checked) {
      err.textContent = 'Marque a autorização de uso dos dados para enviar a solicitação.';
      $('privacyAccept').focus();
      return;
    }

    const formattedPhone = waCheck.formatted;
    const isAvulsa = state.mode === 'avulsa';
    const totalCents = currentTotalCents(store);
    const fishQty = currentSeafoodQty(store);
    const keySig = JSON.stringify([state.mode, items.map((i) => [i.code, i.qty]), name, phoneDigits, delivery, address]);

    if (document.querySelector('meta[name="nc-environment"][content="pilot"]') && !window.NC_OPERATIONAL) {
      err.textContent='Servidor indisponível. Não foi registrado nenhum pedido.'; return;
    }
    if (window.NC_OPERATIONAL) {
      if (submitting) return;
      const payload = {name, phone:formattedPhone, email, orderType:isAvulsa?'avulsa':'combo', combo:isAvulsa?totalSelected():state.mode, items:items.map(({code,qty})=>({code,qty})),delivery,address,preferredDate,notes,marketing,consent:true};
      const signature = JSON.stringify(payload);
      if (signature !== requestSignature) {
        requestSignature=signature;
        requestKey=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
      }
      submitting=true;
      const button=e.target.querySelector('button[type="submit"]'); if(button) button.disabled=true;
      try {
        const response=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,requestId:requestKey})});
        const order=await response.json(); if(!response.ok) throw Error(order.error||'Não foi possível registrar.');
        const box=$('orderResultBox'); box.hidden=false;
        box.innerHTML=`<h3>Solicitação registrada · ${esc(order.id)}</h3><p>Aguardando aprovação comercial. Valor-base ${esc(D.formatMoney(order.totalBase))}. Frete e eventual ajuste de frutos do mar serão confirmados pela equipe antes do pagamento. Nenhuma cobrança foi gerada.</p><p>Guarde o link privado para acompanhar o pedido em outro dispositivo. Não compartilhe com terceiros.</p><a class="btn btn-dark" href="/pedido/acompanhar/#${encodeURIComponent(order.trackingToken)}">Acompanhar solicitação</a>`;
        box.scrollIntoView({behavior:'smooth',block:'nearest'});
      } catch(ex) {err.textContent=ex.message+' Se necessário, atualize o cardápio e revise a seleção.';}
      finally {submitting=false;if(button)button.disabled=false;}
      return;
    }
    let order;
    try {
      order = D.addOrder(store, {
        key: keySig,
        name,
        phone: formattedPhone,
        email,
        orderType: isAvulsa ? 'avulsa' : 'combo',
        combo: isAvulsa ? totalSelected() : state.mode,
        items,
        delivery,
        address,
        preferredDate,
        notes,
        marketing
      });
      saveStore(store);
    } catch (ex) {
      err.textContent = ex.message;
      return;
    }

    const clientMsg = D.buildClientWhatsAppMessage({
      orderType: order.orderType,
      combo: order.combo,
      total: totalCents,
      hasSeafood: fishQty > 0,
      goal: state.goalSummary,
      items: order.items,
      name: order.name,
      phone: order.phone,
      email: order.email,
      delivery: order.delivery,
      address: order.address,
      preferredDate: order.preferredDate,
      notes: order.notes,
      marketing: order.marketing
    });

    const box = $('orderResultBox');
    box.hidden = false;
    box.innerHTML = `
      <h3>Solicitação registrada (demonstração local) · Protocolo ${esc(order.id)}</h3>
      <p style="margin:0 0 10px;font-size:13.5px">
        Status atual: <strong>Aguardando aprovação comercial</strong>. Nenhum pedido real foi enviado e nenhuma cobrança foi gerada.
        A rota Google Maps de entrega é gerada apenas no ambiente interno autorizado (não aparece ao cliente).
      </p>
      <p style="margin:0 0 6px;font-size:12.5px;font-weight:700">Prévia da mensagem convencional do cliente (sem CPF e sem rota interna):</p>
      <pre class="message-preview" id="clientWhatsappPreview">${esc(clientMsg)}</pre>
      <div class="modal-actions" style="justify-content:flex-start">
        <a class="btn btn-primary" href="https://wa.me/5511933944302?text=${encodeURIComponent(clientMsg)}" target="_blank" rel="noopener noreferrer">Abrir pedido no WhatsApp</a>
        <a class="btn btn-dark" href="pedido/acompanhar/index.html?token=${encodeURIComponent(order.trackingToken)}">Acompanhar solicitação (link privado demo)</a>
        <a class="btn btn-outline-dark" href="gestao/index.html#pedidos">Ver no painel de Gestão (interno)</a>
      </div>
    `;
    box.querySelector('.message-preview')?.insertAdjacentHTML('afterend', '<p>Ao abrir o WhatsApp, revise a mensagem e confirme o envio. A equipe ainda confirmará pratos, frete e valor final.</p>');
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /* ==================== EVENTS & INIT ==================== */
  function init() {
    restoreCart();
    const nav = $('mainNav');
    const toggle = $('navToggle');
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    });
    nav.querySelectorAll('a').forEach((a) =>
      a.addEventListener('click', () => {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      })
    );

    $('headerSearchBtn').addEventListener('click', () => {
      if (!catalogMounted) renderBuilder(true);
      $('cardapio').scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => $('menuSearch').focus(), 250);
    });
    $('headerCartBtn').addEventListener('click', () => {
      const store = loadStore();
      if (isSelectionReady(store)) openCheckout();
      else {
        if (!catalogMounted) renderBuilder(true);
        $('cardapio').scrollIntoView({ behavior: 'smooth' });
      }
    });

    $('ctaVerCardapio').addEventListener('click', (e) => {
      e.preventDefault();
      if (!catalogMounted) renderBuilder(true);
      const target = $('cardapioTitle');
      target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      target.focus({ preventScroll: true });
    });

    // WhatsApp contact bubble & footer button
    $('waFloatingBtn')?.addEventListener('click', () => openModal('waModal'));
    $('footerWaBtn')?.addEventListener('click', () => openModal('waModal'));

    document.querySelectorAll('[data-quick-filter]').forEach((card) => {
      card.addEventListener('click', () => {
        const f = card.dataset.quickFilter;
        state.filter = f;
        document.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === f)));
        renderBuilder();
      });
    });

    document.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => switchMode(btn.dataset.mode, false));
    });
    document.querySelectorAll('[data-choose-combo]').forEach((btn) => {
      btn.addEventListener('click', () => switchMode(btn.dataset.chooseCombo, true));
    });
    $('chooseAvulsasBtn').addEventListener('click', () => switchMode('avulsa', true));
    $('openAssistantFromCatalog').addEventListener('click', () => {
      $('assistente').scrollIntoView({ behavior: 'smooth' });
    });

    $('menuSearch').addEventListener('input', renderBuilder);
    document.querySelectorAll('[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filter = btn.dataset.filter;
        document.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        renderBuilder();
      });
    });
    $('dishGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-code]');
      if (!btn || btn.disabled) return;
      adjustDish(btn.dataset.code, Number(btn.dataset.step));
    });
    $('clearSelectionBtn').addEventListener('click', () => {
      state.selected = {};
      state.goalSummary = 'Seleção manual';
      renderBuilder();
    });
    $('openCheckoutBtn').addEventListener('click', openCheckout);

    // Assistant controls (multi-select routines + LIVE smartphone preview!)
    document.querySelectorAll('[data-routine]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.routine;
        if (state.routines.has(id) && state.routines.size > 1) {
          state.routines.delete(id);
        } else {
          state.routines.add(id);
        }
        btn.setAttribute('aria-pressed', String(state.routines.has(id)));
        renderPhonePreview();
      });
    });
    document.querySelectorAll('[data-meal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.meal = btn.dataset.meal;
        document.querySelectorAll('[data-meal]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        renderPhonePreview();
      });
    });
    document.querySelectorAll('[data-pref]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.pref = btn.dataset.pref;
        document.querySelectorAll('[data-pref]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        renderPhonePreview();
      });
    });
    document.querySelectorAll('[data-assist-qty]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.assistQty = Number(btn.dataset.assistQty);
        document.querySelectorAll('[data-assist-qty]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        renderPhonePreview();
      });
    });
    $('assistIncludeSeafood').addEventListener('change', renderPhonePreview);

    $('generateSuggestionBtn').addEventListener('click', () => {
      const store = loadStore();
      state.draftSuggestion = buildAssistantSuggestion(store);
      renderSuggestionModal();
      openModal('suggestionModal');
    });

    $('suggestionRows').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-draft-step]');
      if (!btn || btn.disabled) return;
      const code = btn.dataset.code;
      const delta = Number(btn.dataset.draftStep);
      const cur = state.draftSuggestion[code] || 0;
      const next = cur + delta;
      if (next <= 0) delete state.draftSuggestion[code];
      else state.draftSuggestion[code] = next;
      renderSuggestionModal();
    });

    function commitSuggestion(goToCheckout) {
      const routineLabels = { trabalho: 'Trabalho', casa: 'Em casa', treino: 'Treino', corridos: 'Dias corridos' };
      state.mode = state.assistQty;
      state.selected = { ...state.draftSuggestion };
      state.goalSummary = `Assistente (${[...state.routines].map((r) => routineLabels[r]).join(' + ')} · ${state.meal})`;
      renderBuilder();
      closeModal('suggestionModal');
      if (goToCheckout) openCheckout();
      else $('cardapio').scrollIntoView({ behavior: 'smooth' });
    }

    $('applyToCatalogBtn').addEventListener('click', () => commitSuggestion(false));
    $('applyAndCheckoutBtn').addEventListener('click', () => commitSuggestion(true));

    document.querySelectorAll('input[name="deliveryType"]').forEach((r) => r.addEventListener('change', syncDeliveryPanel));
    $('lookupCepBtn').addEventListener('click', lookupCep);
    $('customerPhone')?.addEventListener('input', (e) => {
      e.target.value = formatWhatsAppMask(e.target.value);
    });
    $('checkoutForm').addEventListener('submit', handleCheckoutSubmit);

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.overlay').forEach((ov) => {
      ov.addEventListener('mousedown', (e) => {
        if (e.target === ov) closeModal(ov.id);
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const open = document.querySelector('.overlay.is-open');
        if (open) closeModal(open.id);
      }
    });

    // Real kitchen carousel controls
    const track = $('realCarouselTrack');
    const dots = [...document.querySelectorAll('#realCarouselDots .carousel-dot')];
    if (track && dots.length) {
      let currentSlide = 0;
      const slides = [...track.querySelectorAll('.real-carousel-slide')];
      const stops = () => {
        const max = Math.max(0, track.scrollWidth - track.clientWidth);
        const firstLeft = slides[0]?.offsetLeft || 0;
        const positions = [];
        slides.forEach((slide, index) => {
          const left = Math.min(max, Math.max(0, slide.offsetLeft - firstLeft));
          if (!positions.some((position) => Math.abs(position.left - left) < 2)) positions.push({ index, left });
        });
        return positions;
      };
      const syncDots = (positions, active) => {
        dots.forEach((dot, index) => {
          dot.hidden = !positions.some((position) => position.index === index);
          dot.setAttribute('aria-current', String(index === active));
        });
      };
      const goToSlide = (idx) => {
        const positions = stops();
        if (!positions.length) return;
        const destination = positions.find((position) => position.index === idx) || positions[positions.length - 1];
        currentSlide = destination.index;
        track.scrollTo({ left: destination.left, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        syncDots(positions, currentSlide);
      };
      const advance = (delta) => {
        const positions = stops();
        if (!positions.length) return;
        const current = Math.max(0, positions.findIndex((position) => position.index === currentSlide));
        goToSlide(positions[(current + delta + positions.length) % positions.length].index);
      };
      $('carouselPrev')?.addEventListener('click', () => advance(-1));
      $('carouselNext')?.addEventListener('click', () => advance(1));
      dots.forEach((d) => d.addEventListener('click', () => goToSlide(Number(d.dataset.slide))));
      track.addEventListener('scroll', () => {
        if (!track.clientWidth) return;
        const positions = stops();
        const closest = positions.reduce((best, position) => Math.abs(position.left - track.scrollLeft) < Math.abs(best.left - track.scrollLeft) ? position : best, positions[0]);
        if (!closest) return;
        currentSlide = closest.index;
        syncDots(positions, currentSlide);
      }, { passive: true });
      window.addEventListener('resize', () => goToSlide(currentSlide));
      // Measure after the browser has laid out all initial DOM updates.
      const observeKitchenSize = () => {
        if ('ResizeObserver' in window) {
          new ResizeObserver(() => syncDots(stops(), currentSlide)).observe(track);
        } else if (document.readyState === 'complete') {
          syncDots(stops(), currentSlide);
        } else {
          window.addEventListener('load', () => syncDots(stops(), currentSlide), { once: true });
        }
      };
      if ('IntersectionObserver' in window) {
        const kitchenVisibility = new IntersectionObserver(entries => {
          if (entries.some(entry => entry.isIntersecting)) {
            kitchenVisibility.disconnect();
            observeKitchenSize();
          }
        }, { rootMargin: '300px 0px' });
        kitchenVisibility.observe(track);
      } else {
        observeKitchenSize();
      }
    }

    window.addEventListener('storage', () => {
      renderBuilder(catalogMounted);
      renderPhonePreview();
    });
    syncDeliveryPanel();
    renderPhonePreview();
    if(window.NC_OPERATIONAL) syncComboPrices(loadStore());
    if (totalSelected() > 0) renderBuilder(false);
    try {
      const existingRaw = localStorage.getItem(D.STORAGE_KEY);
      if (existingRaw) {
        const parsed = JSON.parse(existingRaw);
        if (parsed && parsed.promotions && parsed.promotions.length > 0) {
          syncComboPrices(parsed);
        }
      }
    } catch {}

    const catalogSection = $('cardapio');
    const mountWhenOpen = () => {
      if (!catalogSection.hidden && !catalogMounted) renderBuilder(true);
    };
    // The catalog is a hidden dialog, not a below-the-fold content section.
    // Scrolling the storefront must not build its entire hidden grid.
    // Observe actual visibility changes, including hash/deep-link and keyboard navigation.
    const catalogVisibility = new MutationObserver(mountWhenOpen);
    catalogVisibility.observe(catalogSection, { attributes: true, attributeFilter: ['hidden'] });
    mountWhenOpen();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
