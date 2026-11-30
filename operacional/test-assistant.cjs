'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const project = __dirname;
const D = require(path.join(project, 'public/core.js'));
const catalogContext = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(project, 'public/catalog.js'), 'utf8'), catalogContext);
const catalog = JSON.parse(JSON.stringify(catalogContext.window.NC_CATALOG));
const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, {
    value: '', checked: false, textContent: '', innerHTML: '', hidden: false,
    focus() {}, scrollIntoView() {},
    querySelector() { return { insertAdjacentHTML() {} }; }
  });
  return elements.get(id);
}
const storage = new Map();
const context = {
  window: { NutricompDemo: D, NC_CATALOG: catalog },
  document: {
    getElementById: element,
    querySelector(selector) {
      if (selector === '.phone-foot') return element('phoneFoot');
      if (selector === 'input[name="deliveryType"]:checked') return { value: 'retirada' };
      return null;
    }
  },
  localStorage: {
    getItem(key) { return storage.get(key) || null; },
    setItem(key, value) { storage.set(key, value); }
  }
};
const source = fs.readFileSync(path.join(project, 'public/app.js'), 'utf8').replace(
  "document.addEventListener('DOMContentLoaded', init);",
  'globalThis.audit = { state, buildAssistantSuggestion, renderPhonePreview, handleCheckoutSubmit, restoreCart, persistCart };'
);
vm.runInNewContext(source, context);
const { state, buildAssistantSuggestion: suggest, renderPhonePreview, handleCheckoutSubmit } = context.audit;
const store = D.initial(catalog);
let cases = 0;
for (const qty of [10, 20, 30]) {
  for (let mask = 1; mask < 16; mask++) {
    state.routines = new Set(['trabalho', 'casa', 'treino', 'corridos'].filter((_, i) => mask & (1 << i)));
    for (const meal of ['Almoço', 'Jantar', 'Almoço e jantar']) {
      for (const pref of ['equilibrada', 'proteinas', 'leve', 'vegetariano']) {
        for (const sea of [false, true]) {
          state.assistQty = qty;
          state.meal = meal;
          state.pref = pref;
          element('assistIncludeSeafood').checked = sea;
          const result = suggest(store);
          const entries = Object.entries(result);
          assert.equal(entries.reduce((sum, [, q]) => sum + q, 0), qty);
          assert.ok(entries.every(([code, q]) => Number.isInteger(q) && q > 0 && store.catalog.some((d) => d.code === code && d.active)));
          const seafood = D.seafoodCount(entries.map(([code, q]) => ({ code, qty: q })), store.catalog);
          assert.equal(seafood, sea ? 2 : 0);
          assert.equal(JSON.stringify(result), JSON.stringify(suggest(store)), 'same answers must keep the same suggestion');
          cases++;
        }
      }
    }
  }
}
console.log(`PASS — ${cases} assistant combinations: exact total, real active recipes, deterministic mix, seafood limit`);
state.assistQty = 30;
state.pref = 'equilibrada';
element('assistIncludeSeafood').checked = false;
function signature(routines, meal) {
  state.routines = new Set(routines);
  state.meal = meal;
  return JSON.stringify(suggest(store));
}
assert.equal(new Set(['trabalho', 'casa', 'treino', 'corridos'].map((routine) => signature([routine], 'Almoço e jantar'))).size, 4);
assert.equal(new Set(['Almoço', 'Jantar', 'Almoço e jantar'].map((meal) => signature(['trabalho', 'corridos'], meal))).size, 3);
const mixed = signature(['trabalho', 'casa'], 'Almoço e jantar');
assert.notEqual(mixed, signature(['trabalho'], 'Almoço e jantar'));
assert.notEqual(mixed, signature(['casa'], 'Almoço e jantar'));
console.log('PASS — routines, mixed work/home context, and meal periods visibly affect the suggestion');
const limited = D.initial(catalog);
limited.catalog.forEach((dish) => { dish.active = ['2', '13'].includes(dish.code); });
element('assistIncludeSeafood').checked = true;
state.assistQty = 20;
const limitedMix = suggest(limited);
assert.equal(Object.values(limitedMix).reduce((a, b) => a + b, 0), 20);
assert.deepEqual(Object.keys(limitedMix).sort(), ['13', '2']);
assert.ok(limitedMix['13'] <= 2);
console.log('PASS — unavailable dishes are excluded without losing the selected quantity');
storage.set(D.STORAGE_KEY, JSON.stringify(store));
renderPhonePreview();
const expectedMix = suggest(store);
const phone = element('phoneLiveList').innerHTML;
for (const [code, qty] of Object.entries(expectedMix)) {
  assert.ok(phone.includes(store.catalog.find((d) => d.code === code).name.replace(/&/g, '&amp;')));
  assert.ok(phone.includes(`${qty} unidade`));
}
assert.equal((phone.match(/class="phone-item"/g) || []).length, Object.keys(expectedMix).length);
assert.match(element('phoneFoot').textContent, /20 refeições.*Imagens ilustrativas/);
console.log('PASS — phone displays every recipe and identifies illustrations and exact quantity');
state.mode = 10;
state.selected = { '2': 10 };
element('customerName').value = 'Cliente Fictício de Teste';
element('customerPhone').value = '(11) 99998-7654';
element('privacyAccept').checked = true;
handleCheckoutSubmit({ preventDefault() {} });
assert.equal(element('checkoutError').textContent, '');
const resultHtml = element('orderResultBox').innerHTML;
assert.match(resultHtml, /https:\/\/wa\.me\/5511933944302\?text=/);
const encodedMessage = resultHtml.match(/wa\.me\/5511933944302\?text=([^\"]+)/)[1];
const message = decodeURIComponent(encodedMessage);
assert.match(message, /10 marmitas de 350 g/);
assert.match(message, /VALOR-BASE: R\$\s*220,00/);
assert.ok(!message.includes('google.com/maps'));
assert.ok(!message.includes('CPF'));
assert.match(resultHtml, /target="_blank" rel="noopener noreferrer"/);
console.log('PASS — checkout prepares the correct WhatsApp message for manual confirmation without internal route or document');

// Reload round trip: keep the cart, prune disabled recipes and enforce limits
// again when a locally stored cart is stale or has been modified.
state.mode = 20;
state.selected = {'1': 12, '13': 2};
context.audit.persistCart();
state.mode = 10;
state.selected = {};
context.audit.restoreCart();
assert.equal(state.mode, 20);
assert.equal(state.selected['1'], 12);
assert.equal(state.selected['13'], 2);
const staleStore = D.initial(catalog);
staleStore.catalog.find(d => d.code === '1').active = false;
storage.set(D.STORAGE_KEY, JSON.stringify(staleStore));
context.audit.restoreCart();
assert.equal(state.selected['1'], undefined);
storage.set(D.STORAGE_KEY, JSON.stringify(D.initial(catalog)));
storage.set(D.STORAGE_KEY + ':cart', JSON.stringify({mode:10,selected:{'13':8,'2.1':100,'unknown':3}}));
context.audit.restoreCart();
assert.equal(state.selected['13'], 2);
assert.equal(state.selected['2.1'], 8);
assert.equal(state.selected.unknown, undefined);
console.log('PASS — cart survives reload and rejects disabled recipes, excess quantities and excess seafood');

// Check the real carousel event handlers against strip geometry, rather than a
// one-image-per-viewport assumption. Desktop displays five of seven photos.
const handlers = new Map();
function control(id) {
  return { addEventListener(type, handler) { handlers.set(`${id}:${type}`, handler); } };
}
const slides = Array.from({ length: 7 }, (_, i) => ({ offsetLeft: i * 110 }));
const dots = Array.from({ length: 7 }, (_, i) => ({
  dataset: { slide: String(i) }, hidden: false, current: '',
  addEventListener(type, handler) { handlers.set(`dot${i}:${type}`, handler); },
  setAttribute(name, value) { if (name === 'aria-current') this.current = value; }
}));
const track = {
  scrollWidth: 760, clientWidth: 540, scrollLeft: 0,
  querySelectorAll() { return slides; },
  addEventListener(type, handler) { handlers.set(`track:${type}`, handler); },
  scrollTo({ left }) { this.scrollLeft = left; handlers.get('track:scroll')?.(); }
};
const controls = { realCarouselTrack: track, carouselPrev: control('prev'), carouselNext: control('next') };
const appSource = fs.readFileSync(path.join(project, 'public/app.js'), 'utf8');
const carouselSource = appSource.slice(appSource.indexOf("    const track = $('realCarouselTrack');"), appSource.indexOf("    window.addEventListener('storage'"));
vm.runInNewContext(carouselSource, {
  $: (id) => controls[id],
  document: { querySelectorAll: () => dots },
  window: { matchMedia: () => ({ matches: true }), addEventListener(type, handler) { handlers.set(`window:${type}`, handler); } }
});
handlers.get('window:load')();
assert.equal(dots.filter((dot) => !dot.hidden).length, 3);
handlers.get('next:click')();
assert.equal(track.scrollLeft, 110);
handlers.get('next:click')();
assert.equal(track.scrollLeft, 220);
handlers.get('next:click')();
assert.equal(track.scrollLeft, 0);
handlers.get('prev:click')();
assert.equal(track.scrollLeft, 220);
assert.equal(dots[2].current, 'true');
// Narrow viewport: each real card is 72% of the track, with a 10px gap.
slides.forEach((slide, i) => { slide.offsetLeft = i * 154; });
track.clientWidth = 200;
track.scrollWidth = 1068;
handlers.get('window:resize')();
assert.equal(track.scrollLeft, 308);
assert.equal(dots.filter((dot) => !dot.hidden).length, 7);
handlers.get('dot6:click')();
assert.equal(track.scrollLeft, 868);
handlers.get('next:click')();
assert.equal(track.scrollLeft, 0);
console.log('PASS — kitchen strip advances one photo, clamps at the last photo, loops, and updates on resize');

const focusElements = new Map();
const frames = [];
const focusDocument = {
  activeElement: null,
  body: { style: {} },
  contains(el) { return el.isConnected; },
  querySelector() { return [...focusElements.values()].find((el) => el.isOverlay && el.classList.contains('is-open')) || null; }
};
function focusElement(id, parent = null, overlay = false) {
  const classes = new Set();
  const el = {
    id, parent, isOverlay: overlay, isConnected: true, inert: false, hidden: false,
    classList: { add: (v) => classes.add(v), remove: (v) => classes.delete(v), contains: (v) => classes.has(v) },
    closest(selector) {
      if (selector === '.overlay') return overlay ? el : parent;
      if (selector === '[inert]') return el.inert ? el : null;
      return null;
    },
    setAttribute() {},
    getClientRects() { return el.hidden ? [] : [{}]; },
    focus() { if (!el.inert && !el.hidden) focusDocument.activeElement = el; },
    querySelector() { return el.closeControl || null; }
  };
  focusElements.set(id, el);
  return el;
}
const trigger = focusElement('generateSuggestionBtn');
const suggestion = focusElement('suggestionModal', null, true);
suggestion.closeControl = focusElement('suggestionClose', suggestion);
const apply = focusElement('applyAndCheckoutBtn', suggestion);
const checkout = focusElement('checkoutModal', null, true);
checkout.closeControl = focusElement('checkoutClose', checkout);
const focusCatalog = focusElement('cardapio');
const catalogTitle = focusElement('cardapioTitle');
focusElement('ctaVerCardapio');
focusCatalog.hidden = true;
const modalFunctions = appSource.slice(appSource.indexOf('  function openModal(id)'), appSource.indexOf('  /* ==================== CHECKOUT'));
const focusContext = {
  $: (id) => focusElements.get(id), document: focusDocument,
  requestAnimationFrame: (fn) => frames.push(fn)
};
vm.runInNewContext(`let lastFocus = null;${modalFunctions};globalThis.modalAudit = { openModal, closeModal };`, focusContext);
const { openModal, closeModal } = focusContext.modalAudit;
const flushFrames = () => { while (frames.length) frames.shift()(); };
trigger.focus();
openModal('suggestionModal');
trigger.inert = true;
closeModal('suggestionModal');
assert.equal(focusDocument.activeElement, suggestion.closeControl, 'return focus waits for inert to be released');
trigger.inert = false;
flushFrames();
assert.equal(focusDocument.activeElement, trigger);
openModal('suggestionModal');
apply.focus();
closeModal('suggestionModal');
openModal('checkoutModal');
flushFrames();
assert.equal(focusDocument.activeElement, checkout.closeControl, 'closing suggestion must not steal focus from checkout');
closeModal('checkoutModal');
flushFrames();
assert.equal(focusDocument.activeElement, trigger, 'chained dialogs restore the original visible trigger');
focusCatalog.hidden = false;
trigger.focus();
openModal('checkoutModal');
trigger.inert = true;
closeModal('checkoutModal');
flushFrames();
assert.equal(focusDocument.activeElement, catalogTitle, 'header trigger becomes inert behind the open catalog');
console.log('PASS — modal focus waits for inert release, preserves chained dialogs, and falls back inside open catalog');
