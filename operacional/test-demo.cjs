'use strict';

const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const D = require('./public/core.js');

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(__dirname + '/public/catalog.js', 'utf8'), sandbox);
const catalog = JSON.parse(JSON.stringify(sandbox.window.NC_CATALOG));

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push({ name, status: 'PASS' });
    console.log('PASS —', name);
  } catch (err) {
    results.push({ name, status: 'FAIL', error: err.message });
    console.error('FAIL —', name, '::', err.message);
    process.exitCode = 1;
  }
}

test('Preços-base em centavos inteiros (30×17=510, 20×19=380, 10×22=220) e avulsas (25/50)', () => {
  assert.equal(D.BASE[30], 51000);
  assert.equal(D.BASE[20], 38000);
  assert.equal(D.BASE[10], 22000);
  assert.equal(D.AVULSA_TRADITIONAL_CENTS, 2500);
  assert.equal(D.AVULSA_SEAFOOD_CENTS, 5000);
  assert.equal(D.cents('30,25'), 3025);
  assert.throws(() => D.cents('-1'));
  assert.throws(() => D.cents('1.234'));
  const avTotal = D.calculateAvulsasTotal(
    [
      { code: '2', qty: 3 },
      { code: '13', qty: 1 }
    ],
    catalog
  );
  assert.equal(avTotal, 3 * 2500 + 5000);
});

test('Frutos do mar: permite 0, 1 ou 2 unidades por combo e bloqueia a 3ª unidade', () => {
  const s = D.initial(catalog);
  // 0 seafood
  const o0 = D.addOrder(s, {
    key: 'sea-0',
    name: 'Cliente Zero',
    combo: 10,
    items: [{ code: '2', qty: 10 }],
    delivery: 'retirada'
  });
  assert.equal(o0.hasSeafood, false);

  // 1 seafood
  const o1 = D.addOrder(s, {
    key: 'sea-1',
    name: 'Cliente Um',
    combo: 10,
    items: [
      { code: '2', qty: 9 },
      { code: '13', qty: 1 }
    ],
    delivery: 'retirada'
  });
  assert.equal(o1.hasSeafood, true);
  assert.equal(o1.seafoodQty, 1);

  // 2 seafood (allowed + confirmable!)
  const o2 = D.addOrder(s, {
    key: 'sea-2',
    name: 'Cliente Dois',
    combo: 10,
    items: [
      { code: '2', qty: 8 },
      { code: '8.2', qty: 1 },
      { code: '13', qty: 1 }
    ],
    delivery: 'retirada'
  });
  assert.equal(o2.hasSeafood, true);
  assert.equal(o2.seafoodQty, 2);
  D.confirm(s, o2.id);
  assert.equal(o2.commercial, 'confirmado');

  // 3 seafood -> MUST throw!
  assert.throws(
    () =>
      D.addOrder(s, {
        key: 'sea-3',
        name: 'Cliente Tres',
        combo: 10,
        items: [
          { code: '2', qty: 7 },
          { code: '8.2', qty: 2 },
          { code: '13', qty: 1 }
        ],
        delivery: 'retirada'
      }),
    /máximo 2 unidades de frutos do mar/i
  );
});

test('Rota Google Maps privada: entrega com acentos, espaços e número gera URL codificada sem API key', () => {
  const s = D.initial(catalog);
  const originStr = D.formatCleanRouteAddress(s.settings.originAddress);
  assert.match(originStr, /Rua Comendador José Xavier Gouveia, 26, Bela Vista, São Paulo - SP, 01319-060, Brasil/);

  const dest = {
    street: 'Rua São João Batista',
    number: '450',
    complement: 'Apto 81 - NÃO enviar',
    neighborhood: 'Consolação',
    city: 'São Paulo',
    uf: 'SP',
    cep: '01304-001',
    country: 'Brasil'
  };
  const order = D.addOrder(s, {
    key: 'route-accents',
    name: 'João da Silva Demo',
    phone: '(11) 98888-7777',
    combo: 10,
    items: [{ code: '2', qty: 10 }],
    delivery: 'entrega',
    address: dest,
    notes: 'Interfone quebrado - NÃO enviar ao Google Maps'
  });

  assert.ok(order.internalRoute && order.internalRoute.url);
  const u = new URL(order.internalRoute.url);
  assert.equal(u.origin + u.pathname, 'https://www.google.com/maps/dir/');
  assert.equal(u.searchParams.get('api'), '1');
  assert.equal(u.searchParams.get('travelmode'), 'driving');
  assert.equal(u.searchParams.get('key'), null);
  assert.equal(u.searchParams.get('origin'), originStr);
  assert.equal(u.searchParams.get('destination'), 'Rua São João Batista, 450, Consolação, São Paulo - SP, 01304-001, Brasil');
  // Must NEVER leak customer name, phone, complement or notes into Google Maps URL!
  assert.ok(!order.internalRoute.url.includes('João da Silva'));
  assert.ok(!order.internalRoute.url.includes('98888'));
  assert.ok(!order.internalRoute.url.includes('Interfone'));
  assert.ok(!order.internalRoute.url.includes('Apto 81'));
});

test('Rota Google Maps privada: retirada e endereço incompleto NÃO geram rota', () => {
  const s = D.initial(catalog);
  const retirada = s.orders.find((o) => o.delivery === 'retirada');
  assert.equal(retirada.internalRoute, null);
  assert.equal(D.criarRotaEntrega('Origem válida', 'Destino válido', 'retirada'), null);

  const incomplete = s.orders.find((o) => o.id === 'NC-9P3V6W');
  assert.equal(incomplete.internalRoute, null);
  assert.equal(D.criarRotaEntrega('', 'Destino válido', 'entrega'), null);
  assert.equal(D.criarRotaEntrega('Origem válida', '', 'entrega'), null);
});

test('Rota Google Maps privada: alterar destino ou origem atualiza pedidos não despachados e registra histórico', () => {
  const s = D.initial(catalog);
  const target = s.orders.find((o) => o.id === 'NC-9P3V6W');
  assert.equal(target.internalRoute, null);

  // Completing address generates route
  D.updateOrderAddress(s, target.id, 'atendimento', 'Lucas', {
    street: 'Rua Augusta',
    number: '1200',
    neighborhood: 'Consolação',
    city: 'São Paulo',
    uf: 'SP',
    cep: '01304-001',
    country: 'Brasil'
  });
  assert.ok(target.internalRoute && target.internalRoute.url.includes('Rua+Augusta'));

  // Non-admin CANNOT change origin address
  assert.throws(
    () =>
      D.updateOriginAddress(s, 'gestor', 'Camila', {
        street: 'Rua Teste',
        number: '10',
        neighborhood: 'Centro',
        city: 'São Paulo',
        uf: 'SP',
        cep: '01001-000'
      }),
    /Somente administrador/i
  );

  // Admin updates origin -> updates non-dispatched delivery orders & logs audit
  const res = D.updateOriginAddress(s, 'administrador', 'administrador', {
    street: 'Rua Comendador José Xavier Gouveia',
    number: '26',
    neighborhood: 'Bela Vista',
    city: 'São Paulo',
    uf: 'SP',
    cep: '01319-060',
    country: 'Brasil'
  });
  assert.ok(res.updatedCount >= 2);
  assert.ok(s.auditLog.some((a) => a.action === 'UPDATE_ORIGIN_ADDRESS'));
});

test('Privacidade estrita: cliente e cozinha NÃO recebem link de rota nem mensagem operacional interna', () => {
  const s = D.initial(catalog);
  const deliveryOrder = s.orders.find((o) => o.id === 'NC-7K4P9Q');
  assert.ok(deliveryOrder.internalRoute && deliveryOrder.internalRoute.url);

  // Client projection
  const clientView = D.projectOrderForRole(deliveryOrder, 'cliente', s);
  assert.equal(clientView.internalRoute, undefined);
  assert.equal(clientView.internalMessage, undefined);
  assert.equal(clientView.address, undefined);
  assert.equal(clientView.phone, undefined);
  assert.ok(!JSON.stringify(clientView).includes('google.com/maps'));
  assert.ok(!JSON.stringify(clientView).includes('Xavier Gouveia'));

  // Kitchen projection
  const kitchenView = D.projectOrderForRole(deliveryOrder, 'cozinha', s);
  assert.equal(kitchenView.internalRoute, undefined);
  assert.equal(kitchenView.internalMessage, undefined);
  assert.equal(kitchenView.address, undefined);
  assert.equal(kitchenView.phone, undefined);
  assert.equal(kitchenView.total, undefined);
  assert.equal(kitchenView.financial, undefined);
  assert.ok(!JSON.stringify(kitchenView).includes('google.com/maps'));

  // Unauthorized roles throw on buildInternalTeamMessage
  assert.throws(() => D.buildInternalTeamMessage(deliveryOrder, s, 'cliente'));
  assert.throws(() => D.buildInternalTeamMessage(deliveryOrder, s, 'cozinha'));

  // Authorized roles receive route & internal message (without CPF)
  for (const r of ['administrador', 'gestor', 'atendimento', 'logistica']) {
    const view = D.projectOrderForRole(deliveryOrder, r, s);
    assert.ok(view.internalRoute && view.internalRoute.url.startsWith('https://www.google.com/maps/dir/'));
    assert.ok(view.internalMessage.includes('Rota de entrega: https://www.google.com/maps/dir/'));
    assert.ok(!view.internalMessage.includes('CPF'));
  }

  // Client WhatsApp message NEVER contains route or origin address or CPF
  const clientWa = D.buildClientWhatsAppMessage({
    orderType: 'combo',
    combo: 20,
    total: 38000,
    hasSeafood: false,
    items: deliveryOrder.items,
    name: deliveryOrder.name,
    phone: deliveryOrder.phone,
    delivery: 'entrega',
    address: deliveryOrder.address
  });
  assert.ok(!clientWa.includes('google.com/maps'));
  assert.ok(!clientWa.includes('Rota de entrega'));
  assert.ok(!clientWa.includes('Xavier Gouveia'));
  assert.ok(!clientWa.includes('CPF'));
});

test('Promoções, vigência, idempotência, bloqueio de prato e sequência cozinha + logística', () => {
  const s = D.initial(catalog);
  const t = Date.parse('2026-11-29T12:00:00-03:00');
  D.promo(s, {
    title: 'Promo Demo 30',
    combo: 30,
    type: 'fixed',
    value: 3000,
    start: new Date(t).toISOString(),
    end: new Date(t + 3600000).toISOString()
  });
  assert.equal(D.offer(s, 30, t - 1).total, 51000);
  assert.equal(D.offer(s, 30, t).total, 48000);
  assert.equal(D.offer(s, 30, t + 3600000).total, 51000);

  const o = D.addOrder(s, {
    key: 'idem-01',
    name: 'Pessoa Teste',
    combo: 10,
    items: [{ code: '2', qty: 10 }],
    delivery: 'entrega',
    address: {
      street: 'Av. Brigadeiro Luís Antônio',
      number: '2000',
      neighborhood: 'Bela Vista',
      city: 'São Paulo',
      uf: 'SP',
      cep: '01318-002'
    }
  });
  assert.equal(D.addOrder(s, { key: 'idem-01', combo: 10, items: [{ code: '2', qty: 10 }] }).id, o.id);
  assert.equal(o.commercial, 'solicitacao');
  assert.equal(o.financial, 'pendente');
  assert.throws(() => D.advance(s, o.id)); // Cannot enter kitchen before commercial confirmation

  // Blocked dish prevents confirmation
  s.catalog.find((d) => d.code === '2').active = false;
  assert.throws(() => D.confirm(s, o.id));
  s.catalog.find((d) => d.code === '2').active = true;

  D.confirm(s, o.id);
  for (let i = 0; i < 4; i++) D.advance(s, o.id);
  assert.equal(o.kitchen, 4);
  assert.equal(o.logistics, 'aguardando agendamento');
  assert.throws(() => D.advance(s, o.id));

  D.updateLogistics(s, o.id, 'agendado', 'logistica', 'Bruno', '2026-12-01T14:00:00.000Z');
  assert.equal(o.logistics, 'agendado');
  D.updateLogistics(s, o.id, 'saiu para entrega', 'logistica', 'Bruno');
  assert.equal(o.logistics, 'saiu para entrega');
  // Dispatched order cannot have delivery address edited
  assert.throws(() => D.updateOrderAddress(s, o.id, 'administrador', 'admin', o.address));
  D.updateLogistics(s, o.id, 'concluído', 'logistica', 'Bruno');
  assert.equal(o.logistics, 'concluído');
});

console.log(`\nResumo: ${results.filter((r) => r.status === 'PASS').length}/${results.length} PASS`);
