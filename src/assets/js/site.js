/* Nutri Vitória Ribeiro · interações (sem dependências, ~4 KB) */
(() => {
  'use strict';
  const cfg = window.SITE || {};
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  document.documentElement.classList.add('js');

  /* ---------- Analytics (GA4 só carrega com ID configurado + consentimento) ---------- */
  window.dataLayer = window.dataLayer || [];
  function track(event, params = {}) {
    window.dataLayer.push({ event, ...params });
    if (typeof window.gtag === 'function') window.gtag('event', event, params);
  }
  function loadGA() {
    if (!cfg.ga4 || window.gtag) return;
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', cfg.ga4, { anonymize_ip: true });
    const s = document.createElement('script');
    s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cfg.ga4)}`;
    document.head.appendChild(s);
  }
  if (cfg.ga4) {
    let consent = null;
    try { consent = localStorage.getItem('nvr-consent'); } catch (e) { /* storage indisponível */ }
    if (consent === 'yes') loadGA();
    else if (consent !== 'no') {
      const bar = $('.cookies');
      if (bar) {
        bar.hidden = false;
        bar.addEventListener('click', (e) => {
          const b = e.target.closest('[data-consent]'); if (!b) return;
          try { localStorage.setItem('nvr-consent', b.dataset.consent); } catch (err) { /* ignora */ }
          if (b.dataset.consent === 'yes') loadGA();
          bar.hidden = true;
        });
      }
    }
  }

  // Cliques rastreados (CTAs, Instagram, seletor de caminho)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-track]'); if (!a) return;
    const p = {};
    if (a.dataset.frente) p.frente = a.dataset.frente;
    if (a.dataset.local) p.local = a.dataset.local;
    if (a.dataset.perfil) p.perfil = a.dataset.perfil;
    track(a.dataset.track, p);
  });

  // Profundidade de rolagem 50% / 90%
  const marcos = { 50: false, 90: false };
  const onScroll = () => {
    const h = document.documentElement;
    const pct = ((h.scrollTop + innerHeight) / h.scrollHeight) * 100;
    for (const m of [50, 90]) if (!marcos[m] && pct >= m) { marcos[m] = true; track('scroll_depth', { percent: m }); }
    if (marcos[90]) removeEventListener('scroll', onScroll);
  };
  addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Menu mobile ---------- */
  const btnMenu = $('.topo__menu'), nav = $('#menu');
  if (btnMenu && nav) {
    const set = (open) => { btnMenu.setAttribute('aria-expanded', open); nav.classList.toggle('aberto', open); btnMenu.querySelector('.sr-only').textContent = open ? 'Fechar menu' : 'Abrir menu'; };
    btnMenu.addEventListener('click', () => set(btnMenu.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  }

  /* ---------- Reveal no scroll ---------- */
  const rev = $$('.reveal');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rev.forEach((el) => io.observe(el));
  } else rev.forEach((el) => el.classList.add('in'));
  // Segurança: nunca deixar conteúdo invisível se o observer falhar
  setTimeout(() => rev.forEach((el) => el.classList.add('in')), 2500);

  /* ---------- Formulários → WhatsApp ---------- */
  const maskTel = (v) => {
    const d = v.replace(/\D/g, '').slice(0, 11);
    if (d.length <= 2) return d.length ? `(${d}` : '';
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  };
  const MSG = {
    nome: 'Conta pra gente seu nome.',
    whatsapp: 'Informe um WhatsApp com DDD.',
    lgpd: 'Precisamos do seu consentimento para responder.',
    padrao: 'Preencha este campo.',
  };
  function validar(el) {
    let msg = '';
    if (el.type === 'checkbox') { if (el.required && !el.checked) msg = MSG.lgpd; }
    else if (el.dataset.mask === 'tel') { if (el.value.replace(/\D/g, '').length < 10) msg = MSG.whatsapp; }
    else if (el.required && el.value.trim().length < (el.minLength > 0 ? el.minLength : 1)) msg = MSG[el.name] || MSG.padrao;
    const erro = document.getElementById(`${el.id}-erro`);
    if (erro) { erro.textContent = msg; el.setAttribute('aria-describedby', erro.id); }
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }

  $$('form.lead').forEach((form) => {
    const frente = form.dataset.frente;
    const campos = $$('input:not([type=hidden]):not([name=site]), select', form);

    campos.forEach((el) => {
      if (el.dataset.mask === 'tel') el.addEventListener('input', () => { el.value = maskTel(el.value); });
      el.addEventListener('blur', () => { if (el.value || el.type === 'checkbox') validar(el); });
      el.addEventListener('change', () => { if (el.getAttribute('aria-invalid')) validar(el); });
    });

    // Campos condicionais (ex.: idade só para bebê/criança)
    $$('[data-show-when]', form).forEach((box) => {
      const [nome, vals] = box.dataset.showWhen.split(':');
      const alvo = form.elements[nome];
      const upd = () => { box.hidden = !vals.split(',').includes(alvo.value); };
      alvo.addEventListener('change', upd); upd();
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (form.elements.site && form.elements.site.value) return; // honeypot
      const visiveis = campos.filter((el) => !el.closest('[hidden]'));
      const ok = visiveis.map(validar).every(Boolean);
      if (!ok) { const inv = visiveis.find((el) => el.getAttribute('aria-invalid') === 'true'); if (inv) inv.focus(); return; }

      const d = Object.fromEntries(new FormData(form));
      delete d.site; delete d.lgpd;
      const linhas = frente === 'escola'
        ? ['Olá, Vitória! Vim pelo site e gostaria de uma proposta do Magia de Nutrir.', '',
           `Nome: ${d.nome}`, `Cargo: ${d.cargo}`, `Instituição: ${d.instituicao}`, `Cidade: ${d.cidade}`,
           d.alunos ? `Nº de alunos: ${d.alunos}` : null, `Interesse: ${d.interesse}`]
        : ['Olá, Vitória! Vim pelo site e gostaria de agendar uma consulta.', '',
           `Nome: ${d.nome}`, `WhatsApp: ${d.whatsapp}`, `Para quem: ${d.para_quem}`,
           d.idade ? `Idade da criança: ${d.idade}` : null, `Principal dificuldade: ${d.dificuldade}`];
      const texto = linhas.filter((l) => typeof l === 'string').join('\n');
      const url = `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(texto)}`;

      // Cópia opcional para planilha/CRM (Formspree, Make, n8n…) se FORM_ENDPOINT estiver configurado
      if (cfg.formEndpoint) {
        try {
          fetch(cfg.formEndpoint, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ frente, ...d, origem: location.href }) }).catch(() => {});
        } catch (err) { /* não bloqueia o envio */ }
      }

      track(frente === 'escola' ? 'form_submit_escola' : 'form_submit_clinico', { frente });
      window.open(url, '_blank', 'noopener');

      const fb = $('[data-wa-fallback]', form); if (fb) fb.href = url;
      form.classList.add('enviado');
      const ty = $('.obrigado', form); ty.hidden = false; ty.focus();
    });
  });
})();
