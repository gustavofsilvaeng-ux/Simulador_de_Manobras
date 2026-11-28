#!/usr/bin/env node
/* Gera cenarios/index.json a partir do "meta" de cada cenário.
   Uso (na raiz do repositório):  node scripts/build.js            */

const fs = require('fs');
const path = require('path');

const BASE = path.join(__dirname, '..', 'cenarios');
const OUT = path.join(BASE, 'index.json');

const CATEGORIES = [
  'Linha', 'Transformador', 'Barramento', 'Disjuntor e meio',
  'Reator', 'Capacitor', 'Compensador', 'Emergência'
];

let warnings = 0;
const warn = msg => { warnings++; console.warn('⚠ ' + msg); };

function walk(dir) {
  let files = [];
  fs.readdirSync(dir).forEach(item => {
    const full = path.join(dir, item);
    if (fs.statSync(full).isDirectory()) {
      files = files.concat(walk(full));
    } else if (
      item.endsWith('.json') &&
      item !== 'index.json' &&
      !item.startsWith('_')
    ) {
      files.push(full);
    }
  });
  return files;
}

function readJSON(file) {
  const txt = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  return JSON.parse(txt);
}

function extractMeta(file) {
  const rel = path.relative(BASE, file).replace(/\\/g, '/');

  let data;
  try {
    data = readJSON(file);
  } catch (e) {
    warn(`${rel}: JSON inválido (${e.message}). Ignorado.`);
    return null;
  }

  const m = data && data.meta;
  if (!m || !m.id) {
    warn(`${rel}: faltou meta.id. Ignorado.`);
    return null;
  }

  const id = String(m.id).trim();

  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) {
    warn(`${rel}: meta.id "${id}" inválido (use letras, números, _ e -). Ignorado.`);
    return null;
  }

  const base = path.basename(file, '.json');
  if (base !== id) warn(`${rel}: nome do arquivo difere do meta.id ("${id}").`);

  if (!m.nome) warn(`${id}: sem "nome" (a lista vai mostrar o id).`);

  let cat = String(m.categoria || '').trim();
  if (!cat) {
    warn(`${id}: sem categoria, usando "Geral".`);
    cat = 'Geral';
  } else if (!CATEGORIES.includes(cat)) {
    warn(`${id}: categoria "${cat}" fora da lista padrão (mantida).`);
  }

  /* contagem de equipamentos */
  let eq = 0;
  const subs = data.project && data.project.subs;
  if (Array.isArray(subs)) {
    subs.forEach(s => { if (Array.isArray(s.nodes)) eq += s.nodes.length; });
  } else {
    warn(`${id}: sem project.subs (cenário vazio).`);
  }

  return {
    id,
    arquivo: rel,
    nome: String(m.nome || id).trim().slice(0, 100),
    categoria: cat,
    descricao: String(m.descricao || '').trim().slice(0, 400),
    tags: Array.isArray(m.tags) ? m.tags.slice(0, 10).map(t => String(t).slice(0, 30)) : [],
    dificuldade: Math.min(5, Math.max(1, Math.round(Number(m.dificuldade)) || 1)),
    tensao: Number(m.tensao) || null,
    equipamentos: eq,
    versao: Number(m.versao) > 0 ? Number(m.versao) : 1,
    treinamento: m.treinamento === true,
    rascunho: m.rascunho === true
  };
}

console.log('🔨 Gerando cenarios/index.json...\n');

if (!fs.existsSync(BASE)) {
  console.error('✖ Pasta "cenarios" não encontrada.');
  process.exit(1);
}

const items = [];
const seen = new Set();

walk(BASE).sort().forEach(f => {
  const m = extractMeta(f);
  if (!m) return;

  if (seen.has(m.id)) {
    warn(`${m.id}: id repetido (${m.arquivo}). Ignorado.`);
    return;
  }
  seen.add(m.id);
  items.push(m);

  console.log(
    `✔ ${m.id}${m.rascunho ? ' [RASCUNHO]' : ''} — ${m.nome} ` +
    `(${m.categoria}, ★${m.dificuldade}, ${m.equipamentos} eq.)`
  );
});

items.sort((a, b) => a.id.localeCompare(b.id));

const index = {
  versao: 1,
  atualizado: new Date().toISOString().split('T')[0],
  total: items.length,
  publicos: items.filter(i => !i.rascunho).length,
  cenarios: items
};

fs.writeFileSync(OUT, JSON.stringify(index, null, 2) + '\n', 'utf8');

console.log(`\n✅ ${path.relative(process.cwd(), OUT)} gerado`);
console.log(
  `📊 Total: ${index.total} | Públicos: ${index.publicos} | ` +
  `Rascunhos: ${index.total - index.publicos} | Avisos: ${warnings}`
);
