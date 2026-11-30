(function (root) {
  'use strict';

  const STORAGE_KEY = 'nutricomp-demo-v3';
  const BASE = { 10: 22000, 20: 38000, 30: 51000 };
  const UNIT_CENTS = { 10: 2200, 20: 1900, 30: 1700 };
  const AVULSA_TRADITIONAL_CENTS = 2500;
  const AVULSA_SEAFOOD_CENTS = 5000;
  const MAX_SEAFOOD_PER_COMBO = 2;

  const STEPS = [
    'Aguardando cozinha',
    'Recebido pela cozinha',
    'Em preparação',
    'Liberado',
    'Enviado para agendamento'
  ];

  const LOGISTICS_STEPS = [
    'não enviado',
    'aguardando agendamento',
    'aguardando retirada',
    'agendado',
    'saiu para entrega',
    'concluído'
  ];

  const ROLES = {
    administrador: {
      label: 'Administrador',
      canEditSettings: true,
      canManageUsers: true,
      canSeeOrders: true,
      canConfirmOrder: true,
      canManageCatalog: true,
      canManagePromos: true,
      canSeeClients: true,
      canSeeFinancial: true,
      canSeeRoute: true,
      canEditAddress: true,
      canManageLogistics: true,
      canSeeReports: true
    },
    gestor: {
      label: 'Gestor',
      canEditSettings: false,
      canManageUsers: false,
      canSeeOrders: true,
      canConfirmOrder: true,
      canManageCatalog: true,
      canManagePromos: true,
      canSeeClients: true,
      canSeeFinancial: true,
      canSeeRoute: true,
      canEditAddress: true,
      canManageLogistics: true,
      canSeeReports: true
    },
    atendimento: {
      label: 'Atendimento',
      canEditSettings: false,
      canManageUsers: false,
      canSeeOrders: true,
      canConfirmOrder: true,
      canManageCatalog: false,
      canManagePromos: false,
      canSeeClients: true,
      canSeeFinancial: true,
      canSeeRoute: true,
      canEditAddress: true,
      canManageLogistics: true,
      canSeeReports: false
    },
    logistica: {
      label: 'Logística',
      canEditSettings: false,
      canManageUsers: false,
      canSeeOrders: false,
      canConfirmOrder: false,
      canManageCatalog: false,
      canManagePromos: false,
      canSeeClients: false,
      canSeeFinancial: false,
      canSeeRoute: true,
      canEditAddress: true,
      canManageLogistics: true,
      canSeeReports: false
    },
    cozinha: {
      label: 'Cozinha',
      canEditSettings: false,
      canManageUsers: false,
      canSeeOrders: false,
      canConfirmOrder: false,
      canManageCatalog: false,
      canManagePromos: false,
      canSeeClients: false,
      canSeeFinancial: false,
      canSeeRoute: false,
      canEditAddress: false,
      canManageLogistics: false,
      canSeeReports: false
    },
    cliente: {
      label: 'Cliente',
      canEditSettings: false,
      canManageUsers: false,
      canSeeOrders: false,
      canConfirmOrder: false,
      canManageCatalog: false,
      canManagePromos: false,
      canSeeClients: false,
      canSeeFinancial: false,
      canSeeRoute: false,
      canEditAddress: false,
      canManageLogistics: false,
      canSeeReports: false
    }
  };

  const DEFAULT_ORIGIN = {
    street: 'Rua Comendador José Xavier Gouveia',
    number: '26',
    neighborhood: 'Bela Vista',
    city: 'São Paulo',
    uf: 'SP',
    cep: '01319-060',
    country: 'Brasil',
    confirmedByOwner: true,
    updatedAt: '2026-11-29T21:30:00.000Z',
    updatedBy: 'administrador'
  };

  const now = () => new Date().toISOString();

  function cleanDigits(v) {
    return String(v || '').replace(/\D/g, '');
  }

  function formatCep(v) {
    const d = cleanDigits(v);
    return d.length === 8 ? `${d.slice(0, 5)}-${d.slice(5)}` : String(v || '').trim();
  }

  function formatMoney(centsVal) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format((Number(centsVal) || 0) / 100);
  }

  function randomToken(len = 32) {
    const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let out = '';
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const bytes = new Uint8Array(len);
      crypto.getRandomValues(bytes);
      for (const b of bytes) out += alphabet[b % alphabet.length];
      return out;
    }
    for (let i = 0; i < len; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
    return out;
  }

  function randomProtocol() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const bytes = new Uint8Array(6);
      crypto.getRandomValues(bytes);
      for (const b of bytes) out += chars[b % chars.length];
      return 'NC-' + out;
    }
    for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return 'NC-' + out;
  }

  function isCompleteAddress(addr) {
    if (!addr || typeof addr !== 'object') return false;
    const cep = cleanDigits(addr.cep);
    return (
      String(addr.street || '').trim().length >= 3 &&
      String(addr.number || '').trim().length >= 1 &&
      String(addr.neighborhood || '').trim().length >= 2 &&
      String(addr.city || '').trim().length >= 2 &&
      /^[A-Za-z]{2}$/.test(String(addr.uf || '').trim()) &&
      cep.length === 8
    );
  }

  // Strictly clean address for Google Maps: NEVER include customer name, phone, CPF, notes, or unnecessary complement
  function formatCleanRouteAddress(addr) {
    if (!isCompleteAddress(addr)) return '';
    const street = String(addr.street).trim();
    const number = String(addr.number).trim();
    const neighborhood = String(addr.neighborhood).trim();
    const city = String(addr.city).trim();
    const uf = String(addr.uf).trim().toUpperCase();
    const cep = formatCep(addr.cep);
    const country = String(addr.country || 'Brasil').trim() || 'Brasil';
    return `${street}, ${number}, ${neighborhood}, ${city} - ${uf}, ${cep}, ${country}`;
  }

  function formatDisplayAddress(addr, deliveryType) {
    if (deliveryType === 'retirada') return 'Retirada no local (horário a confirmar com a equipe)';
    if (!addr || typeof addr !== 'object') return 'Endereço não informado';
    const parts = [];
    const streetNum = [String(addr.street || '').trim(), String(addr.number || '').trim()].filter(Boolean).join(', ');
    if (streetNum) parts.push(streetNum);
    if (String(addr.complement || '').trim()) parts.push(String(addr.complement).trim());
    if (String(addr.neighborhood || '').trim()) parts.push(String(addr.neighborhood).trim());
    const cityUf = [String(addr.city || '').trim(), String(addr.uf || '').trim().toUpperCase()].filter(Boolean).join('/');
    if (cityUf) parts.push(cityUf);
    if (cleanDigits(addr.cep).length === 8) parts.push('CEP ' + formatCep(addr.cep));
    if (String(addr.reference || '').trim()) parts.push('Ref.: ' + String(addr.reference).trim());
    return parts.join(' · ') || 'Endereço incompleto';
  }

  // Pure function per contract section 5 — Google Maps URLs (no API key, no paid API, no automatic distance)
  function criarRotaEntrega(origemConfirmada, destinoValidado, tipo) {
    if (tipo !== 'entrega' || !String(origemConfirmada || '').trim() || !String(destinoValidado || '').trim()) {
      return null;
    }
    const u = new URL('https://www.google.com/maps/dir/');
    u.search = new URLSearchParams({
      api: '1',
      origin: String(origemConfirmada).trim(),
      destination: String(destinoValidado).trim(),
      travelmode: 'driving'
    }).toString();
    return u.toString();
  }

  function canSeeRoute(role) {
    return Boolean(ROLES[role] && ROLES[role].canSeeRoute);
  }

  function isOrderDispatched(order) {
    return order.logistics === 'saiu para entrega' || order.logistics === 'concluído';
  }

  function syncOrderRoute(state, order, actor = 'Sistema', reason = 'Cálculo de rota privada') {
    if (!order) return null;
    if (order.delivery !== 'entrega') {
      order.internalRoute = null;
      return null;
    }
    if (isOrderDispatched(order)) {
      return order.internalRoute || null;
    }
    const originStr = formatCleanRouteAddress(state.settings && state.settings.originAddress);
    const destStr = formatCleanRouteAddress(order.address);
    const url = criarRotaEntrega(originStr, destStr, order.delivery);
    if (!url) {
      order.internalRoute = null;
      return null;
    }
    const changed =
      !order.internalRoute ||
      order.internalRoute.url !== url ||
      order.internalRoute.originSnapshot !== originStr ||
      order.internalRoute.destinationSnapshot !== destStr;

    const snapshot = {
      url,
      originSnapshot: originStr,
      destinationSnapshot: destStr,
      updatedAt: now(),
      updatedBy: actor
    };
    order.internalRoute = snapshot;
    if (!Array.isArray(order.routeHistory)) order.routeHistory = [];
    if (changed) {
      order.routeHistory.push({
        at: snapshot.updatedAt,
        actor,
        reason,
        originSnapshot: originStr,
        destinationSnapshot: destStr,
        url
      });
    }
    return snapshot;
  }

  function cents(s) {
    if (!/^\d+(?:[.,]\d{1,2})?$/.test(String(s))) {
      throw Error('Use um valor positivo com até duas casas decimais.');
    }
    const [a, b = ''] = String(s).replace(',', '.').split('.');
    const n = Number(a) * 100 + Number(b.padEnd(2, '0'));
    if (!Number.isSafeInteger(n)) throw Error('Valor fora do limite.');
    return n;
  }

  function offer(state, combo, date = Date.now()) {
    const base = BASE[combo];
    if (!base) return { total: 0, discount: 0, promotion: null };
    const p = (state.promotions || []).find(
      (x) => x.active && x.combo === combo && date >= Date.parse(x.start) && date < Date.parse(x.end)
    );
    if (!p) return { total: base, discount: 0, promotion: null };
    const discount = p.type === 'percent' ? Math.round((base * p.value) / 10000) : p.value;
    return { total: Math.max(0, base - discount), discount, promotion: p.title };
  }

  function calculateAvulsasTotal(items, catalog) {
    return (items || []).reduce((sum, item) => {
      const dish = (catalog || []).find((d) => d.code === item.code);
      const unit = dish && dish.group === 'mar' ? AVULSA_SEAFOOD_CENTS : AVULSA_TRADITIONAL_CENTS;
      return sum + unit * item.qty;
    }, 0);
  }

  function seafoodCount(items, catalog) {
    return (items || []).reduce((sum, item) => {
      const dish = (catalog || []).find((d) => d.code === item.code);
      return sum + (dish && dish.group === 'mar' ? item.qty : 0);
    }, 0);
  }

  // Fixed known bug: mar dishes are ALLOWED (up to MAX_SEAFOOD_PER_COMBO per combo) when active!
  function available(state, items) {
    return (items || []).filter(
      (i) => !state.catalog.some((d) => d.code === i.code && d.active)
    );
  }

  function event(o, text, actor = 'Atendimento demo', internalOnly = false) {
    if (!Array.isArray(o.events)) o.events = [];
    o.events.push({ at: now(), actor, text, internalOnly: Boolean(internalOnly) });
  }

  function addAudit(state, actor, role, action, details) {
    if (!Array.isArray(state.auditLog)) state.auditLog = [];
    state.auditLog.unshift({
      at: now(),
      actor,
      role,
      action,
      details
    });
    if (state.auditLog.length > 100) state.auditLog.length = 100;
  }

  function initial(catalog) {
    const normalizedCatalog = (catalog || []).map((d) => ({
      ...d,
      active: true
    }));

    const state = {
      version: 3,
      settings: {
        originAddress: { ...DEFAULT_ORIGIN },
        deliveryHours: '10h às 18h ou conforme agendamento prévio',
        pixCnpjInfo: '24.548.092/0001-07'
      },
      users: [
        {
          id: 'u-admin',
          username: 'administrador',
          name: 'Administrador Nutricomp',
          role: 'administrador',
          active: true,
          mustChangePassword: true,
          passwordNotice: 'Senha temporária forte entregue por canal privado (troca obrigatória no 1º acesso — inativa na demo)',
          createdAt: '2026-11-29T10:00:00.000Z'
        },
        {
          id: 'u-gestor',
          username: 'gestor.operacao',
          name: 'Camila (Gestão demo)',
          role: 'gestor',
          active: true,
          mustChangePassword: false,
          createdAt: '2026-11-29T10:05:00.000Z'
        },
        {
          id: 'u-atend',
          username: 'atendimento.equipe',
          name: 'Lucas (Atendimento demo)',
          role: 'atendimento',
          active: true,
          mustChangePassword: false,
          createdAt: '2026-11-29T10:10:00.000Z'
        },
        {
          id: 'u-cozinha',
          username: 'cozinha.producao',
          name: 'Ana (Cozinha demo)',
          role: 'cozinha',
          active: true,
          mustChangePassword: false,
          createdAt: '2026-11-29T10:15:00.000Z'
        },
        {
          id: 'u-log',
          username: 'logistica.entregas',
          name: 'Bruno (Logística demo)',
          role: 'logistica',
          active: true,
          mustChangePassword: false,
          createdAt: '2026-11-29T10:20:00.000Z'
        }
      ],
      catalog: normalizedCatalog,
      promotions: [],
      auditLog: [
        {
          at: '2026-11-29T21:30:00.000Z',
          actor: 'administrador',
          role: 'administrador',
          action: 'CONFIG_ORIGEM',
          details: 'Endereço de saída Nutricomp cadastrado: Rua Comendador José Xavier Gouveia, 26, Bela Vista, São Paulo - SP, 01319-060, Brasil'
        }
      ],
      orders: [
        {
          id: 'NC-7K4P9Q',
          trackingToken: 'tk_demo_mariana_9f8e7d6c5b4a3210fedcba98',
          name: 'Mariana Silva (Demo)',
          phone: '(11) 99000-1122',
          email: 'mariana.demo@exemplo.invalid',
          orderType: 'combo',
          combo: 20,
          items: [
            { code: '2', name: 'Frango com arroz 7 grãos e purê de mandioquinha', qty: 10 },
            { code: '4', name: 'Búrguer de patinho com arroz 7 grãos e legumes', qty: 10 }
          ],
          hasSeafood: false,
          total: 38000,
          discount: 0,
          promotion: null,
          commercial: 'confirmado',
          kitchen: 0,
          logistics: 'não enviado',
          financial: 'pendente',
          delivery: 'entrega',
          address: {
            street: 'Avenida Paulista',
            number: '1578',
            complement: 'Conjunto 42',
            neighborhood: 'Bela Vista',
            city: 'São Paulo',
            uf: 'SP',
            cep: '01310-200',
            country: 'Brasil',
            reference: 'Próximo ao MASP'
          },
          preferredDate: '',
          notes: 'Entregar na portaria principal.',
          marketing: false,
          created: now(),
          routeHistory: [],
          events: [
            { at: now(), actor: 'Site demo', text: 'Solicitação fictícia recebida', internalOnly: false },
            { at: now(), actor: 'Atendimento demo', text: 'Pedido fictício confirmado pela equipe', internalOnly: false }
          ]
        },
        {
          id: 'NC-8M5R2T',
          trackingToken: 'tk_demo_rafael_1a2b3c4d5e6f7890abcdef12',
          name: 'Rafael Souza (Demo)',
          phone: '(11) 98000-3344',
          email: '',
          orderType: 'combo',
          combo: 10,
          items: [
            { code: '2', name: 'Frango com arroz 7 grãos e purê de mandioquinha', qty: 6 },
            { code: '14.1', name: 'Patinho desfiado com arroz 7 grãos e legumes', qty: 4 }
          ],
          hasSeafood: false,
          total: 22000,
          discount: 0,
          promotion: null,
          commercial: 'solicitacao',
          kitchen: 0,
          logistics: 'não enviado',
          financial: 'pendente',
          delivery: 'retirada',
          address: null,
          preferredDate: '',
          notes: 'Retirada no período da tarde.',
          marketing: true,
          created: now(),
          routeHistory: [],
          events: [
            { at: now(), actor: 'Site demo', text: 'Solicitação fictícia recebida', internalOnly: false }
          ]
        },
        {
          id: 'NC-9P3V6W',
          trackingToken: 'tk_demo_carla_778899aabbccddeeff001122',
          name: 'Carla Mendes (Demo)',
          phone: '(11) 97000-5566',
          email: 'carla.demo@exemplo.invalid',
          orderType: 'combo',
          combo: 30,
          items: [
            { code: '11', name: 'Sobrecoxa com arroz integral 7 grãos, feijão, cenoura, ervilha e brócolis', qty: 14 },
            { code: '14.1', name: 'Patinho desfiado com arroz 7 grãos e legumes', qty: 14 },
            { code: '8.2', name: 'Iscas de peixe com arroz, feijão e legumes', qty: 1 },
            { code: '13', name: 'Filé de peixe com arroz 7 grãos e legumes', qty: 1 }
          ],
          hasSeafood: true,
          total: 51000,
          discount: 0,
          promotion: null,
          commercial: 'solicitacao',
          kitchen: 0,
          logistics: 'não enviado',
          financial: 'pendente',
          delivery: 'entrega',
          address: {
            street: 'Rua Augusta',
            number: '',
            complement: '',
            neighborhood: 'Consolação',
            city: 'São Paulo',
            uf: 'SP',
            cep: '',
            country: 'Brasil',
            reference: ''
          },
          preferredDate: '',
          notes: 'Exemplo com endereço incompleto para validar status Rota pendente de endereço.',
          marketing: false,
          created: now(),
          routeHistory: [],
          events: [
            { at: now(), actor: 'Site demo', text: 'Solicitação fictícia recebida (com 2 unidades de frutos do mar sob confirmação de valor)', internalOnly: false }
          ]
        }
      ]
    };

    state.orders.forEach((o) => syncOrderRoute(state, o, 'Sistema', 'Rota inicial demonstrativa'));
    return state;
  }

  function updateOriginAddress(state, actorRole, actorName, newAddress) {
    if (!ROLES[actorRole] || !ROLES[actorRole].canEditSettings) {
      throw Error('Somente administrador pode alterar o endereço de saída da Nutricomp.');
    }
    const clean = {
      street: String(newAddress.street || '').trim(),
      number: String(newAddress.number || '').trim(),
      neighborhood: String(newAddress.neighborhood || '').trim(),
      city: String(newAddress.city || '').trim(),
      uf: String(newAddress.uf || '').trim().toUpperCase(),
      cep: formatCep(newAddress.cep),
      country: String(newAddress.country || 'Brasil').trim() || 'Brasil',
      confirmedByOwner: true,
      updatedAt: now(),
      updatedBy: actorName || 'administrador'
    };
    if (!isCompleteAddress(clean)) {
      throw Error('Informe logradouro, número, bairro, cidade, UF (2 letras) e CEP (8 dígitos).');
    }
    const prev = formatCleanRouteAddress(state.settings.originAddress);
    state.settings.originAddress = clean;
    const next = formatCleanRouteAddress(clean);
    let updatedCount = 0;
    for (const order of state.orders) {
      if (order.delivery === 'entrega' && !isOrderDispatched(order)) {
        syncOrderRoute(state, order, actorName || 'administrador', 'Atualização do endereço de saída da Nutricomp');
        event(order, 'Rota privada atualizada após alteração do endereço de saída.', actorName || 'administrador', true);
        updatedCount++;
      }
    }
    addAudit(
      state,
      actorName || 'administrador',
      actorRole,
      'UPDATE_ORIGIN_ADDRESS',
      `Origem alterada de "${prev || 'não configurada'}" para "${next}". ${updatedCount} pedido(s) não despachado(s) atualizado(s).`
    );
    return { origin: next, updatedCount };
  }

  function updateOrderAddress(state, orderId, actorRole, actorName, newAddress) {
    if (!ROLES[actorRole] || !ROLES[actorRole].canEditAddress) {
      throw Error('Seu papel não tem permissão para alterar o endereço de entrega.');
    }
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) throw Error('Pedido não encontrado.');
    if (order.delivery !== 'entrega') throw Error('Pedido de retirada não possui rota de entrega.');
    if (isOrderDispatched(order)) throw Error('Não é permitido alterar rota de pedido já despachado.');

    const clean = {
      street: String(newAddress.street || '').trim(),
      number: String(newAddress.number || '').trim(),
      complement: String(newAddress.complement || '').trim(),
      neighborhood: String(newAddress.neighborhood || '').trim(),
      city: String(newAddress.city || '').trim(),
      uf: String(newAddress.uf || '').trim().toUpperCase(),
      cep: formatCep(newAddress.cep),
      country: String(newAddress.country || 'Brasil').trim() || 'Brasil',
      reference: String(newAddress.reference || '').trim()
    };
    order.address = clean;
    const route = syncOrderRoute(state, order, actorName || actorRole, 'Atualização do endereço de entrega');
    event(
      order,
      route
        ? 'Endereço de entrega atualizado e rota Google Maps privada regenerada.'
        : 'Endereço de entrega atualizado (rota permanece pendente até completar os campos obrigatórios).',
      actorName || actorRole,
      true
    );
    addAudit(
      state,
      actorName || actorRole,
      actorRole,
      'UPDATE_ORDER_ADDRESS',
      `Pedido ${order.id}: destino atualizado para "${formatDisplayAddress(clean, 'entrega')}".`
    );
    return order;
  }

  function confirm(state, id, actor = 'Atendimento demo') {
    const o = state.orders.find((x) => x.id === id);
    if (!o || o.commercial !== 'solicitacao') {
      throw Error('Apenas solicitações podem ser confirmadas.');
    }
    if (available(state, o.items).length) {
      throw Error('Substitua os pratos indisponíveis antes de confirmar.');
    }
    if (o.orderType !== 'avulsa' && seafoodCount(o.items, state.catalog) > MAX_SEAFOOD_PER_COMBO) {
      throw Error('Máximo de 2 unidades de frutos do mar por combo.');
    }
    o.commercial = 'confirmado';
    event(o, 'Composição e disponibilidade confirmadas pela equipe (simulação).', actor, false);
  }

  function advance(state, id, actor = 'Cozinha demo') {
    const o = state.orders.find((x) => x.id === id);
    if (!o || o.commercial !== 'confirmado' || o.kitchen >= 4) {
      throw Error('Etapa não permitida.');
    }
    o.kitchen++;
    event(o, STEPS[o.kitchen], actor, false);
    if (o.kitchen === 4) {
      o.logistics = o.delivery === 'retirada' ? 'aguardando retirada' : 'aguardando agendamento';
    }
  }

  function updateLogistics(state, id, nextStage, actorRole, actorName, scheduledIso) {
    if (!ROLES[actorRole] || !ROLES[actorRole].canManageLogistics) {
      throw Error('Sem permissão para atualizar logística.');
    }
    const o = state.orders.find((x) => x.id === id);
    if (!o || o.commercial !== 'confirmado' || o.kitchen < 4) {
      throw Error('Aguarde a cozinha concluir e enviar o pedido para agendamento.');
    }
    if (nextStage === 'agendado') {
      if (!scheduledIso) throw Error('Informe a data e o horário agendados.');
      o.scheduled = scheduledIso;
      o.logistics = 'agendado';
      event(o, 'Agendamento confirmado com o cliente.', actorName || actorRole, false);
    } else if (nextStage === 'saiu para entrega') {
      if (o.delivery !== 'entrega') throw Error('Pedido de retirada não sai para entrega.');
      if (o.logistics !== 'agendado') throw Error('Agende a entrega antes de registrar saída.');
      o.logistics = 'saiu para entrega';
      event(o, 'Pedido saiu para entrega.', actorName || actorRole, false);
    } else if (nextStage === 'concluído') {
      if (o.delivery === 'entrega' && o.logistics !== 'saiu para entrega') {
        throw Error('Registre a saída para entrega antes de concluir.');
      }
      if (o.delivery === 'retirada' && o.logistics !== 'aguardando retirada' && o.logistics !== 'agendado') {
        throw Error('Aguarde o pedido estar pronto para retirada.');
      }
      o.logistics = 'concluído';
      event(o, o.delivery === 'retirada' ? 'Retirada concluída pelo cliente.' : 'Entrega concluída.', actorName || actorRole, false);
    } else {
      throw Error('Etapa logística inválida.');
    }
    addAudit(state, actorName || actorRole, actorRole, 'LOGISTICS_UPDATE', `Pedido ${o.id} -> ${o.logistics}`);
    return o;
  }

  function promo(state, p) {
    if (
      !BASE[p.combo] ||
      !String(p.title || '').trim() ||
      !['fixed', 'money', 'percent'].includes(p.type) ||
      !(Date.parse(p.start) < Date.parse(p.end)) ||
      p.value <= 0 ||
      p.value > (p.type === 'percent' ? 10000 : BASE[p.combo])
    ) {
      throw Error('Confira título, desconto e período da promoção.');
    }
    state.promotions.push({ ...p, id: 'P' + Date.now(), active: true });
  }

  function addOrder(state, o) {
    const old = o.key ? state.orders.find((v) => v.key && v.key === o.key) : null;
    if (old) return old;

    const items = Array.isArray(o.items) ? o.items : [];
    const totalQty = items.reduce((n, i) => n + i.qty, 0);
    const isAvulsa = o.orderType === 'avulsa' || (!BASE[o.combo] && totalQty >= 1 && totalQty <= 9);

    if (items.some((i) => !Number.isInteger(i.qty) || i.qty <= 0)) {
      throw Error('Revise as quantidades selecionadas.');
    }
    if (available(state, items).length) {
      throw Error('Há pratos indisponíveis na seleção. Revise o cardápio.');
    }

    const fishQty = seafoodCount(items, state.catalog);
    let total = 0;
    let promotion = null;
    let discount = 0;

    if (isAvulsa) {
      if (totalQty < 1 || totalQty > 9) {
        throw Error('Pedidos avulsos aceitam de 1 a 9 marmitas de 350 g.');
      }
      total = calculateAvulsasTotal(items, state.catalog);
    } else {
      if (!BASE[o.combo] || totalQty !== o.combo) {
        throw Error('A soma das marmitas deve fechar exatamente 10, 20 ou 30 unidades.');
      }
      if (fishQty > MAX_SEAFOOD_PER_COMBO) {
        throw Error('Permitido no máximo 2 unidades de frutos do mar por combo.');
      }
      const price = offer(state, o.combo);
      total = price.total;
      promotion = price.promotion;
      discount = price.discount;
    }

    const delivery = o.delivery === 'retirada' ? 'retirada' : 'entrega';
    const order = {
      id: o.id || randomProtocol(),
      trackingToken: o.trackingToken || randomToken(32),
      key: o.key || null,
      signature: o.signature || null,
      name: String(o.name || '').trim(),
      phone: String(o.phone || '').trim(),
      email: String(o.email || '').trim(),
      orderType: isAvulsa ? 'avulsa' : 'combo',
      combo: isAvulsa ? totalQty : o.combo,
      items: items.map((i) => ({ code: i.code, name: i.name, qty: i.qty })),
      hasSeafood: fishQty > 0,
      seafoodQty: fishQty,
      total,
      promotion,
      discount,
      commercial: 'solicitacao',
      kitchen: 0,
      logistics: 'não enviado',
      financial: 'pendente',
      delivery,
      address: delivery === 'entrega' ? o.address || null : null,
      preferredDate: String(o.preferredDate || '').trim(),
      notes: String(o.notes || '').trim(),
      marketing: Boolean(o.marketing),
      created: now(),
      routeHistory: [],
      events: [
        {
          at: now(),
          actor: 'Site demo',
          text: 'Solicitação fictícia registrada neste navegador (aguardando aprovação comercial).',
          internalOnly: false
        }
      ]
    };

    syncOrderRoute(state, order, 'Sistema', 'Solicitação criada');
    state.orders.unshift(order);
    return order;
  }

  // Private operational message for INTERNAL team WhatsApp ONLY (NEVER exposed to customer browser/wa.me)
  function buildInternalTeamMessage(order, state, role) {
    if (!canSeeRoute(role)) {
      throw Error('Acesso negado: mensagem operacional interna restrita a papéis autorizados.');
    }
    const itemsText = (order.items || []).map((i) => `• ${i.qty}× [${i.code}] ${i.name}`).join('\n');
    const typeLabel =
      order.orderType === 'avulsa'
        ? `Avulsas (${order.combo} marmitas de 350 g)`
        : `Combo de ${order.combo} marmitas de 350 g`;
    const routeLine =
      order.delivery === 'retirada'
        ? 'Modalidade retirada: sem rota de entrega.'
        : order.internalRoute && order.internalRoute.url
          ? `Rota de entrega: ${order.internalRoute.url}`
          : 'Rota de entrega: Rota pendente de endereço';

    const lines = [
      `[NUTRICOMP · OPERAÇÃO INTERNA]`,
      `Protocolo: ${order.id}`,
      `Status comercial: ${order.commercial === 'solicitacao' ? 'Aguardando aprovação comercial' : order.commercial}`,
      `Cliente: ${order.name}`,
      `Contato: ${order.phone || 'Não informado'}`,
      `Pedido: ${typeLabel}`,
      `Pratos:\n${itemsText}`,
      `Modalidade: ${order.delivery === 'retirada' ? 'Retirada no local' : 'Entrega'}`,
      `Endereço: ${formatDisplayAddress(order.address, order.delivery)}`,
      order.preferredDate ? `Data preferida: ${order.preferredDate}` : null,
      order.notes ? `Observações: ${order.notes}` : null,
      `Valor-base: ${formatMoney(order.total)}${order.hasSeafood && order.orderType !== 'avulsa' ? ' (frutos do mar sob confirmação de valor final)' : ''}`,
      `Frete e total final: a confirmar pela equipe antes do pagamento`,
      routeLine
    ].filter(Boolean);

    return lines.join('\n');
  }

  // Public customer-facing WhatsApp message: NEVER contains CPF/CNPJ, NEVER contains Google Maps route or origin address!
  function buildClientWhatsAppMessage(orderPayload) {
    const itemsText = (orderPayload.items || []).map((i) => `• ${i.qty}× [${i.code}] ${i.name}`).join('\n');
    const typeLabel =
      orderPayload.orderType === 'avulsa'
        ? `${orderPayload.combo} marmitas avulsas de 350 g`
        : `Combo de ${orderPayload.combo} marmitas de 350 g`;

    const lines = [
      `Olá, Nutricomp! Gostaria de enviar esta solicitação de pedido para conferência da equipe.`,
      ``,
      `PEDIDO: ${typeLabel}`,
      `VALOR-BASE: ${formatMoney(orderPayload.total)} (frete à parte, a confirmar${orderPayload.hasSeafood && orderPayload.orderType !== 'avulsa' ? '; frutos do mar com valor final sob confirmação' : ''})`,
      orderPayload.goal ? `ROTINA / PREFERÊNCIA: ${orderPayload.goal}` : null,
      `PRATOS:\n${itemsText}`,
      ``,
      `NOME: ${orderPayload.name}`,
      `WHATSAPP: ${orderPayload.phone}`,
      orderPayload.email ? `E-MAIL: ${orderPayload.email}` : null,
      `RECEBIMENTO: ${orderPayload.delivery === 'retirada' ? 'Retirada no local' : 'Entrega'}`,
      `ENDEREÇO: ${formatDisplayAddress(orderPayload.address, orderPayload.delivery)}`,
      orderPayload.preferredDate ? `DATA PREFERIDA: ${orderPayload.preferredDate}` : null,
      orderPayload.notes ? `OBSERVAÇÕES: ${orderPayload.notes}` : null,
      `PAGAMENTO: somente após aprovação comercial (a equipe confirmará disponibilidade, frete e valor final antes de orientar o PIX).`,
      `OFERTAS: ${orderPayload.marketing ? 'Autorizo receber ofertas dos meus pratos preferidos por WhatsApp' : 'Não desejo mensagens promocionais'}`,
      ``,
      `Entendo que esta é uma solicitação e que o pedido só é confirmado após retorno da equipe.`
    ].filter((l) => l !== null);

    return lines.join('\n');
  }

  // Strict server-style role projection: strips private route/contacts/financials from unauthorized roles
  function projectOrderForRole(order, role, state) {
    if (!order) return null;
    if (role === 'cliente') {
      return {
        id: order.id,
        trackingToken: order.trackingToken,
        orderType: order.orderType,
        combo: order.combo,
        items: order.items,
        hasSeafood: order.hasSeafood,
        commercial: order.commercial,
        kitchen: order.kitchen,
        logistics: order.logistics,
        delivery: order.delivery,
        scheduled: order.scheduled || null,
        created: order.created,
        events: (order.events || []).filter((e) => !e.internalOnly)
      };
    }
    if (role === 'cozinha') {
      return {
        id: order.id,
        firstName: String(order.name || '').split(' ')[0] || 'Cliente',
        orderType: order.orderType,
        combo: order.combo,
        items: order.items,
        commercial: order.commercial,
        kitchen: order.kitchen,
        created: order.created,
        events: (order.events || []).filter((e) => !e.internalOnly)
      };
    }
    if (role === 'logistica') {
      return {
        id: order.id,
        name: order.name,
        phone: order.phone,
        delivery: order.delivery,
        address: order.address,
        preferredDate: order.preferredDate,
        notes: order.notes,
        commercial: order.commercial,
        kitchen: order.kitchen,
        logistics: order.logistics,
        scheduled: order.scheduled || null,
        internalRoute: order.delivery === 'entrega' ? order.internalRoute || null : null,
        routeHistory: order.delivery === 'entrega' ? order.routeHistory || [] : [],
        internalMessage: buildInternalTeamMessage(order, state, role),
        events: order.events || []
      };
    }
    if (canSeeRoute(role)) {
      return {
        ...order,
        internalRoute: order.delivery === 'entrega' ? order.internalRoute || null : null,
        internalMessage: buildInternalTeamMessage(order, state, role)
      };
    }
    throw Error('Papel inválido.');
  }

  const api = {
    STORAGE_KEY,
    BASE,
    UNIT_CENTS,
    AVULSA_TRADITIONAL_CENTS,
    AVULSA_SEAFOOD_CENTS,
    MAX_SEAFOOD_PER_COMBO,
    STEPS,
    LOGISTICS_STEPS,
    ROLES,
    DEFAULT_ORIGIN,
    cleanDigits,
    formatCep,
    formatMoney,
    randomToken,
    randomProtocol,
    isCompleteAddress,
    formatCleanRouteAddress,
    formatDisplayAddress,
    criarRotaEntrega,
    canSeeRoute,
    isOrderDispatched,
    syncOrderRoute,
    updateOriginAddress,
    updateOrderAddress,
    cents,
    offer,
    calculateAvulsasTotal,
    seafoodCount,
    available,
    event,
    addAudit,
    initial,
    confirm,
    advance,
    updateLogistics,
    promo,
    addOrder,
    buildInternalTeamMessage,
    buildClientWhatsAppMessage,
    projectOrderForRole
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NutricompDemo = api;
})(typeof window !== 'undefined' ? window : globalThis);
