'use strict';
document.addEventListener('DOMContentLoaded', () => {
  const catalog = document.getElementById('cardapio');
  const closeButton = document.getElementById('closeCatalogBtn');
  const main = document.getElementById('conteudo');
  const background = [document.querySelector('.site-header'), document.querySelector('.site-footer'), document.querySelector('.wa-bubble'), ...main.children].filter(el => el && el !== catalog);
  let catalogReturnFocus = null;
  const currentOverlay = () => document.querySelector('.overlay.is-open');
  function syncInert() {
    const overlay = currentOverlay();
    const locked = !catalog.hidden || !!overlay;
    background.forEach(el => { el.inert = locked; });
    catalog.inert = !!overlay;
    document.body.classList.toggle('catalog-open', !catalog.hidden);
  }
  function openCatalog(trigger) {
    if (catalog.hidden) {
      catalogReturnFocus = trigger || document.activeElement;
      catalog.hidden = false;
      catalog.scrollTop = 0;
    }
    syncInert();
    requestAnimationFrame(() => {
      if (!currentOverlay()) document.getElementById('cardapioTitle').focus({ preventScroll: true });
    });
  }
  function closeCatalog(restore = true) {
    catalog.hidden = true;
    syncInert();
    if (restore && catalogReturnFocus?.isConnected) catalogReturnFocus.focus({ preventScroll: true });
  }
  document.addEventListener('click', event => {
    const target = event.target.closest('a,button');
    if (!target) return;
    const href = target.getAttribute('href');
    if (href === '#inicio') {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    if (href === '#cardapio' || href === '#montagem' || target.matches('[data-choose-combo],#chooseAvulsasBtn,#headerSearchBtn,#headerCartBtn,#applyToCatalogBtn')) {
      if (href) event.preventDefault();
      openCatalog(target);
    }
    if (target.id === 'openAssistantFromCatalog') closeCatalog(false);
  }, true);
  closeButton.addEventListener('click', () => closeCatalog());
  document.addEventListener('keydown', event => {
    const overlay = currentOverlay();
    const activePanel = overlay || (!catalog.hidden ? catalog : null);
    if (!activePanel) return;
    if (event.key === 'Escape' && !overlay) {
      event.preventDefault();
      closeCatalog();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [...activePanel.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex="0"]')].filter(el => el.getClientRects().length && !el.closest('[inert]'));
    if (!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !activePanel.contains(document.activeElement))) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !activePanel.contains(document.activeElement))) {
      event.preventDefault(); first.focus();
    }
  }, true);
  const modalObserver = new MutationObserver(syncInert);
  document.querySelectorAll('.overlay').forEach(el => modalObserver.observe(el, { attributes: true, attributeFilter: ['class'] }));
  if (['#cardapio', '#montagem'].includes(location.hash)) openCatalog(document.getElementById('ctaVerCardapio'));
  window.addEventListener('hashchange', () => {
    if (['#cardapio', '#montagem'].includes(location.hash)) openCatalog();
  });
  const track = document.getElementById('recipesTrack');
  const previous = document.getElementById('recipesPrev');
  const next = document.getElementById('recipesNext');
  function updateRecipes() {
    previous.disabled = track.scrollLeft < 3;
    next.disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 3;
  }
  function moveRecipes(direction) {
    const card = track.querySelector('.recipe-card');
    const gap = parseFloat(getComputedStyle(track).gap) || 14;
    track.scrollBy({ left: direction * (card.getBoundingClientRect().width + gap), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  previous.addEventListener('click', () => moveRecipes(-1));
  next.addEventListener('click', () => moveRecipes(1));
  track.addEventListener('scroll', updateRecipes, { passive: true });
  window.addEventListener('resize', updateRecipes);
  if ('ResizeObserver' in window) new ResizeObserver(updateRecipes).observe(track);
  else window.addEventListener('load', updateRecipes, { once: true });
});
