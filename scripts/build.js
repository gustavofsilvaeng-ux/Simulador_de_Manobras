#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const BASE = path.join(__dirname, '..', 'cenarios');
const OUT = path.join(BASE, 'index.json');

const CATEGORIES = [
  'Linha',
  'Transformador',
  'Barramento',
  'Disjuntor e meio',
  'Reator',
  'Capacitor',
  'Compensador',
  'Emergência'
];

function walk(dir) {
  let files = [];
  fs.readdirSync(dir).forEach(item => {
    const full = path.join(dir, item);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      files = files.concat(walk(full));
    } else if (item.endsWith('.json') && item !== 'index.json') {
      files.push(full);
    }
  });
  return files;
}

function extractMeta(file) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!data.meta || !data.meta.id) {
    console.warn(`⚠ ${path.relative(BASE, file)}: faltou meta.id, ignorado.`);
    return null;
  }

  const m = data.meta;

  /* contagem de equipamentos */
  let eq = 0;
  if (data.project && Array.isArray(data.project.subs)) {
    data.project.subs.forEach(s => {
      if (Array.isArray(s.nodes)) eq += s.nodes.length;
    });
  }

  /* categoria válida */
  let cat = String(m.categoria || '').trim();
  if (!CATEGORIES.includes(cat)) {
    console.warn(`⚠ ${m.id}: categoria "${cat}" inválida, usando "Geral".`);
    cat = 'Geral';
  }

  return {
    id: m.id,
    arquivo: path.relative(BASE, file).replace(/\\/g, '/'),
    nome: String(m.nome || m.id).trim().slice(0, 100),
    categoria: cat,
    descricao: String(m.descricao || '').trim().slice(0, 400),
    tags: Array.isArray(m.tags) ? m.tags.slice(0, 10) : [],
    dificuldade: Math.min(5, Math.max(1, Math.round(Number(m.dificuldade)) || 1)),
    tensao: Number(m.tensao) || null,
    equipamentos: eq,
    versao: Number(m.versao) > 0 ? Number(m.versao) : 1,
    treinamento: m.treinamento === true,
    rascunho: m.rascunho === true
  };
}

console.log('🔨 Gerando index.json...\n');

const files = walk(BASE);
const items = [];

files.forEach(f => {
  const m = extractMeta(f);
  if (m) {
    items.push(m);
    const badge = m.rascunho ? ' [RASCUNHO]' : '';
    console.log(`✔ ${m.id}${badge} — ${m.nome} (${m.categoria}, ★${m.dificuldade})`);
  }
});

items.sort((a, b) => a.id.localeCompare(b.id));

const index = {
  versao: 1,
  atualizado: new Date().toISOString().split('T')[0],
  total: items.length,
  publicos: items.filter(i => !i.rascunho).length,
  cenarios: items
};

fs.writeFileSync(OUT, JSON.stringify(index, null, 2), 'utf8');

console.log(`\n✅ ${OUT}`);
console.log(`📊 Total: ${index.total} | Públicos: ${index.publicos} | Rascunhos: ${index.total - index.publicos}`);
