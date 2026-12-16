// Build sem dependências: copia src/ para dist/ trocando {{CHAVE}} pelos valores
// de site.config.json (ou da variável de ambiente de mesmo nome, se existir).
// Uso: node build.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, copyFileSync, rmSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';

const cfg = JSON.parse(readFileSync('site.config.json', 'utf8'));
delete cfg._comment;
for (const k of Object.keys(cfg)) if (process.env[k] !== undefined && process.env[k] !== '') cfg[k] = process.env[k];
cfg.SITE_URL = cfg.SITE_URL.replace(/\/$/, '');
cfg.ANO = cfg.ANO || String(new Date().getFullYear());
cfg.HOJE = new Date().toISOString().slice(0, 10);

// Valores derivados
const enc = (s) => encodeURIComponent(s);
cfg.WA_LINK = `https://wa.me/${cfg.WHATSAPP}`;
cfg.WA_CLINICO = `${cfg.WA_LINK}?text=${enc('Olá, Vitória! Vim pelo site e gostaria de agendar uma consulta.')}`;
cfg.WA_ESCOLAS = `${cfg.WA_LINK}?text=${enc('Olá, Vitória! Vim pelo site e gostaria de levar o Magia de Nutrir para minha escola/evento.')}`;
cfg.WA_DUVIDA = `${cfg.WA_LINK}?text=${enc('Olá, Vitória! Vim pelo site e tenho uma dúvida.')}`;
cfg.TEL_E164 = `+${cfg.WHATSAPP}`;
cfg.LOCAL = cfg.UF ? `${cfg.CIDADE}/${cfg.UF}` : cfg.CIDADE;
cfg.IG_CLINICO_URL = `https://www.instagram.com/${cfg.IG_CLINICO}/`;
cfg.IG_ESCOLAS_URL = `https://www.instagram.com/${cfg.IG_ESCOLAS}/`;
cfg.TIKTOK_URL = `https://www.tiktok.com/@${cfg.TIKTOK}`;
cfg.CONFIG_JSON = JSON.stringify({
  whatsapp: cfg.WHATSAPP, ga4: cfg.GA4_ID, formEndpoint: cfg.FORM_ENDPOINT,
});

// FAQPage JSON-LD gerado a partir do próprio HTML do FAQ (perguntas e respostas nunca divergem)
const strip = (s) => s.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const indexSrc = readFileSync('src/index.html', 'utf8');
const faq = [...indexSrc.matchAll(/<details class="faq-item"[^>]*>\s*<summary>([\s\S]*?)<\/summary>\s*(?:<!--[\s\S]*?-->\s*)?<div class="faq-a">([\s\S]*?)<\/div>\s*<\/details>/g)]
  .map(([, q, a]) => ({ '@type': 'Question', name: strip(q), acceptedAnswer: { '@type': 'Answer', text: strip(a) } }));
cfg.FAQ_JSONLD = '__FAQ__'; // preenchido depois do render das demais chaves

const TEXT = new Set(['.html', '.txt', '.xml', '.json', '.webmanifest', '.js', '.css']);
const out = 'dist';
rmSync(out, { recursive: true, force: true });

const missing = new Set();
function sub(s) {
  return s.replace(/\{\{([A-Z0-9_]+)\}\}/g, (m, k) => {
    if (!(k in cfg)) { missing.add(k); return m; }
    return cfg[k];
  });
}
const faqJson = JSON.stringify(
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((f) => JSON.parse(sub(JSON.stringify(f)))) },
).replace(/</g, '\\u003c');
const render = (s) => sub(s).replace('__FAQ__', faqJson);
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name), q = join(out, p.slice(4));
    if (statSync(p).isDirectory()) { walk(p); continue; }
    mkdirSync(dirname(q), { recursive: true });
    if (TEXT.has(extname(p))) writeFileSync(q, render(readFileSync(p, 'utf8')));
    else copyFileSync(p, q);
  }
}
walk('src');
if (missing.size) { console.error('Chaves sem valor:', [...missing].join(', ')); process.exit(1); }
console.log(`OK → ${out}/  (${cfg.SITE_URL})`);
