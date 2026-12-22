"use strict";
/**
 * Regras da mensagem de commit. Sem VS Code e sem disco: tudo aqui é testado
 * com 'node --test'.
 */

const FORMATOS = {
  "emoji-tipo": "{emoji} {tipo}{escopo}{quebra}: {assunto}",
  "tipo-emoji": "{tipo}{escopo}{quebra}: {emoji} {assunto}",
  tipo: "{tipo}{escopo}{quebra}: {assunto}",
  emoji: "{emoji} {assunto}",
};
const TIPOS_CONVENCIONAIS = ["feat", "fix", "docs", "style", "refactor", "perf", "test", "build", "ci", "chore", "revert"];
/** O seletor de variação decide só a cor do emoji: comparar sem ele. */
const semVariacao = (s) => s.replace(/\uFE0F/g, "");
const limpar = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function cabecalho({ tipo, escopo, assunto, quebra }, formato = "emoji-tipo") {
  const modelo = FORMATOS[formato] || formato;
  const valores = {
    emoji: tipo.emoji,
    tipo: tipo.tipo,
    escopo: limpar(escopo) ? `(${limpar(escopo)})` : "",
    quebra: quebra ? "!" : "",
    assunto: limpar(assunto),
  };
  return modelo.replace(/\{(\w+)\}/g, (_, k) => valores[k] ?? "").replace(/ {2,}/g, " ").trimStart();
}

/** Quebra o texto em linhas de até n letras, sem cortar palavra. */
function dobrar(texto, n = 72) {
  return texto.split("\n").map((linha) => {
    const saida = [];
    let atual = "";
    for (const p of linha.split(" ")) {
      if (atual && atual.length + p.length + 1 > n) { saida.push(atual); atual = p; }
      else atual = atual ? `${atual} ${p}` : p;
    }
    saida.push(atual);
    return saida.join("\n");
  }).join("\n");
}

function montar(dados, { formato, largura = 72 } = {}) {
  const partes = [cabecalho(dados, formato)];
  const corpo = String(dados.corpo ?? "").trim();
  if (corpo) partes.push(dobrar(corpo, largura));
  const rodape = [];
  if (limpar(dados.quebra)) rodape.push(`BREAKING CHANGE: ${limpar(dados.quebra)}`);
  if (limpar(dados.referencia)) rodape.push(limpar(dados.referencia));
  for (const c of dados.coautores ?? []) rodape.push(`Co-authored-by: ${c}`);
  if (rodape.length) partes.push(rodape.join("\n"));
  return partes.join("\n\n");
}

/** Lê a primeira linha de um commit em qualquer um dos formatos. */
function analisar(texto, tipos) {
  const [primeira = "", ...outras] = String(texto).split(/\r?\n/);
  let resto = primeira.trim();
  let porEmoji = null;
  const tirarEmoji = () => {
    const alvo = semVariacao(resto);
    const t = [...tipos].sort((a, b) => b.emoji.length - a.emoji.length)
      .find((x) => alvo.startsWith(semVariacao(x.emoji)));
    if (!t) return;
    porEmoji = porEmoji || t;
    resto = alvo.slice(semVariacao(t.emoji).length).trim();
  };
  tirarEmoji();
  const m = /^([a-z][\w-]*)(?:\(([^)]*)\))?(!)?:\s*(.*)$/i.exec(resto);
  const conhecidos = new Set([...TIPOS_CONVENCIONAIS, ...tipos.map((t) => t.tipo)]);
  let tipo = porEmoji ? porEmoji.tipo : null, escopo = "", quebra = false;
  if (m && conhecidos.has(m[1].toLowerCase())) {
    tipo = m[1].toLowerCase();
    escopo = m[2] || "";
    quebra = Boolean(m[3]);
    resto = m[4];
    if (!porEmoji) tirarEmoji();
  }
  if (/^BREAKING[ -]CHANGE:/m.test(outras.join("\n"))) quebra = true;
  return { tipo, porEmoji, escopo, quebra, assunto: resto.trim(), corpo: outras.join("\n").trim() };
}

/** Troca o começo da mensagem sem empilhar: quem escolhe duas vezes não quer dois emojis. */
function trocarTipo(texto, tipo, tipos, formato) {
  const a = analisar(texto, tipos);
  const linhas = String(texto).split(/\r?\n/).slice(1);
  let topo = cabecalho({ tipo, escopo: a.escopo, quebra: a.quebra, assunto: a.assunto }, formato);
  if (!a.assunto) topo = topo.replace(/\s*$/, " ");
  return [topo, ...linhas].join("\n");
}

const REGRAS = [
  [/(^|\/)\.github\/workflows\/|(^|\/)\.gitlab-ci|(^|\/)Jenkinsfile$|(^|\/)\.circleci\//, "ci"],
  [/(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?|poetry\.lock|uv\.lock|Cargo\.lock|composer\.lock|Gemfile\.lock|go\.sum|requirements[\w-]*\.txt)$/, "dep-sobe"],
  [/(^|\/)(Dockerfile[\w.-]*|\.dockerignore|(docker-)?compose[\w.-]*\.ya?ml)$/, "docker"],
  [/(^|\/)LICEN[CS]E/i, "licenca"],
  [/(^|\/)\.gitignore$/, "ignorados"],
  [/(^|\/)(tests?|__tests__|testes|spec|e2e)\/|[._-](test|spec)\.\w+$/, "testes"],
  [/\.snap$/, "snapshot"],
  [/\.(md|mdx|rst|adoc|txt)$|(^|\/)docs?\//i, "documentacao"],
  [/(^|\/)(migrations?|migracoes)\/|\.sql$/, "banco"],
  [/(^|\/)(locales?|i18n|l10n|traducoes)\/|package\.nls/, "idioma"],
  [/\.(css|scss|sass|less|styl)$/, "interface"],
  [/\.(png|jpe?g|gif|svg|webp|avif|ico|mp3|wav|mp4|woff2?|ttf)$/i, "arquivos"],
  [/(^|\/)(\.[\w.-]+rc(\.\w+)?|\.editorconfig|\.prettierrc[\w.]*|[\w.-]+\.config\.\w+|tsconfig[\w.]*\.json|\.vscode\/.*|.*\.(toml|ini|ya?ml))$/, "configuracao"],
  [/(^|\/)scripts\/|\.(sh|ps1|bat)$/, "scripts"],
];

/** Os tipos mais prováveis para os arquivos mudados, do mais para o menos. */
function sugerir(arquivos, tipos) {
  if (!arquivos.length) return [];
  const votos = new Map();
  const votar = (id, n) => votos.set(id, (votos.get(id) || 0) + n);
  for (const a of arquivos) {
    const regra = REGRAS.find(([r]) => r.test(a.caminho));
    if (regra) votar(regra[1], 1);
    else votar(a.estado === "novo" ? "novidade" : a.estado === "apagado" ? "remocao" : a.estado === "movido" ? "mover" : "correcao", 1);
  }
  // Código junto com teste ou documentação é uma mudança de código.
  const codigo = ["novidade", "correcao", "remocao", "mover"].filter((id) => votos.has(id));
  if (codigo.length) for (const id of ["testes", "documentacao", "snapshot", "dep-sobe"]) if (votos.has(id)) votos.set(id, 0.4);
  if (votos.has("correcao") && !votos.has("novidade")) votar("refatoracao", 0.3);
  return [...votos].sort((a, b) => b[1] - a[1]).map(([id]) => tipos.find((t) => t.id === id)).filter(Boolean).slice(0, 3);
}

const PASTAS_NEUTRAS = new Set(["src", "app", "lib", "packages", "apps", "libs", "modules", "source", "internal", "pkg", "test", "tests"]);

/** Escopos possíveis: a pasta que os arquivos têm em comum e as já usadas no histórico. */
function escoposPossiveis(arquivos, historico = []) {
  const cont = new Map();
  for (const { caminho } of arquivos) {
    const pastas = caminho.split("/").slice(0, -1).filter((p) => !p.startsWith("."));
    const nome = pastas.find((p) => !PASTAS_NEUTRAS.has(p.toLowerCase()) && !/[()[\]@]/.test(p));
    if (nome) cont.set(nome, (cont.get(nome) || 0) + 1);
  }
  const deArquivos = [...cont].sort((a, b) => b[1] - a[1]).map(([n]) => n);
  return [...new Set([...deArquivos.slice(0, 5), ...historico])];
}

/** "feature/ABC-123-login" → "ABC-123"; "fix/42-foo" → "#42". */
function referenciaDoRamo(ramo = "") {
  const jira = /(?:^|[/_-])([A-Z][A-Z0-9]+-\d+)(?=$|[/_-])/.exec(ramo);
  if (jira) return jira[1];
  const numero = /(?:^|\/)(?:issue-?|gh-?)?#?(\d{1,7})(?=$|[/_-])/i.exec(ramo);
  return numero ? `#${numero[1]}` : "";
}

/** Problemas da mensagem: [{ linha, inicio, fim, grave, codigo, dados }]. */
function validar(texto, tipos, { limite = 72, exigirTipo = true } = {}) {
  const linhas = String(texto).split(/\r?\n/);
  const corte = linhas.findIndex((l) => /^# -+ >8 -+/.test(l));
  const uteis = (corte < 0 ? linhas : linhas.slice(0, corte)).map((l) => (l.startsWith("#") && !/^#\d/.test(l) ? null : l));
  const topo = uteis.findIndex((l) => l !== null && l.trim());
  if (topo < 0) return [];
  const l = uteis[topo];
  if (/^(Merge |Revert "|fixup! |squash! |amend! )/.test(l)) return [];
  const saida = [];
  const a = analisar(l, tipos);
  const p = (codigo, linha, inicio, fim, grave = false, dados = {}) => saida.push({ codigo, linha, inicio, fim, grave, dados });
  if (exigirTipo && !a.tipo) p("sem-tipo", topo, 0, l.length, true);
  if (a.tipo && !a.assunto) p("sem-assunto", topo, 0, l.length, true);
  const letras = [...l].length;
  if (letras > limite) p("longo", topo, limite, l.length, false, { letras, limite });
  if (/[^.]\.$/.test(l.trim())) p("ponto", topo, l.trimEnd().length - 1, l.trimEnd().length);
  const segunda = uteis[topo + 1];
  if (segunda && segunda.trim()) p("sem-linha-vazia", topo + 1, 0, segunda.length);
  return saida;
}

const GRUPOS = [
  ["feat", "Novidades", "Features"], ["fix", "Correções", "Bug fixes"], ["perf", "Desempenho", "Performance"],
  ["refactor", "Por dentro", "Refactoring"], ["docs", "Documentação", "Documentation"], ["style", "Visual", "Style"],
  ["test", "Testes", "Tests"], ["build", "Construção", "Build"], ["ci", "Integração contínua", "CI"],
  ["revert", "Desfeito", "Reverted"], ["chore", "Outros", "Other"],
];

/** @param commits [{ curto, assunto, corpo }] */
function changelog(commits, tipos, { titulo, idioma = "pt", linkDoCommit } = {}) {
  const col = idioma === "pt" ? 1 : 2;
  const grupos = new Map(), quebras = [];
  for (const c of commits) {
    if (/^Merge /.test(c.assunto)) continue;
    const a = analisar(`${c.assunto}\n\n${c.corpo || ""}`, tipos);
    const g = GRUPOS.find((x) => x[0] === a.tipo) || GRUPOS[GRUPOS.length - 1];
    const ref = linkDoCommit ? `[\`${c.curto}\`](${linkDoCommit(c.curto)})` : `\`${c.curto}\``;
    const linha = `- ${a.escopo ? `**${a.escopo}**: ` : ""}${a.assunto || c.assunto} (${ref})`;
    grupos.set(g, [...(grupos.get(g) || []), linha]);
    if (a.quebra) quebras.push(`- ${/^BREAKING[ -]CHANGE:\s*(.+)$/m.exec(c.corpo || "")?.[1] || a.assunto} (${ref})`);
  }
  const partes = [`## ${titulo}`];
  if (quebras.length) partes.push(`### ${idioma === "pt" ? "O que quebra" : "Breaking changes"}\n\n${quebras.join("\n")}`);
  for (const g of GRUPOS) if (grupos.has(g)) partes.push(`### ${g[col]}\n\n${grupos.get(g).join("\n")}`);
  return `${partes.join("\n\n")}\n`;
}

const NIVEL_POR_TIPO = { feat: 2, fix: 1, perf: 1, revert: 1 };
const NIVEL_POR_NOME = { major: 3, minor: 2, patch: 1, none: 0 };
/** O emoji é mais preciso que o tipo: "feat" com 🌐 é tradução, não novidade. */
const nivelDoCommit = (a) => (a.porEmoji ? NIVEL_POR_NOME[a.porEmoji.versao] ?? 0 : NIVEL_POR_TIPO[a.tipo] ?? 0);

/** A próxima versão pelo que mudou. Antes da 1.0.0, quebra sobe o número do meio. */
function proximaVersao(atual, commits, tipos) {
  const m = /^(v?)(\d+)\.(\d+)\.(\d+)/.exec(atual || "v0.0.0");
  if (!m) return null;
  let nivel = 0;
  for (const c of commits) {
    const a = analisar(`${c.assunto}\n\n${c.corpo || ""}`, tipos);
    nivel = Math.max(nivel, a.quebra ? 3 : nivelDoCommit(a));
  }
  if (!nivel) return null;
  let [x, y, z] = m.slice(2).map(Number);
  if (nivel === 3 && x === 0) nivel = 2;
  if (nivel === 3) { x++; y = z = 0; } else if (nivel === 2) { y++; z = 0; } else z++;
  return `${m[1]}${x}.${y}.${z}`;
}

/** O gancho commit-msg: sh puro, sem depender de Node nem da extensão. */
function gancho(tipos, texto) {
  const nomes = [...new Set([...TIPOS_CONVENCIONAIS, ...tipos.map((t) => t.tipo)])].filter((t) => /^[\w-]+$/.test(t));
  const emojis = [...new Set(tipos.map((t) => semVariacao(t.emoji)))].filter((e) => !/['\s]/.test(e)).map(escapar);
  return `#!/bin/sh
# emoji-commits: confere a primeira linha da mensagem. Apague este arquivo para desligar.
linha=$(grep -v '^#' "$1" | sed '/^[[:space:]]*$/d' | head -n 1)
case "$linha" in "Merge "*|'Revert "'*|"fixup! "*|"squash! "*|"amend! "*) exit 0 ;; esac
printf '%s\\n' "$linha" | grep -Eq '^([^[:alnum:][:space:]]+ )?(${nomes.join("|")})(\\([^)]*\\))?!?: .+' && exit 0
printf '%s\\n' "$linha" | grep -Eq '^(${emojis.join("|")}).*[^[:space:]]+' && exit 0
echo "${texto.replace(/["$`\\]/g, "")}" >&2
echo "  feat(login): ..." >&2
exit 1
`;
}

module.exports = {
  FORMATOS, TIPOS_CONVENCIONAIS, analisar, cabecalho, changelog, dobrar, escoposPossiveis, gancho,
  montar, proximaVersao, referenciaDoRamo, sugerir, trocarTipo, validar,
};
