"use strict";
const vscode = require("vscode");
const N = require("./nucleo");
const G = require("./git");
const { cfg, idioma, t } = require("./textos");

const VOLTAR = Symbol("voltar"), SAIR = Symbol("sair");

/** Uma etapa: caixa de escolha ou de texto com botão de voltar e número do passo. */
function etapa(criar, { titulo, passo, total, ...resto }, aoAceitar, preparar) {
  return new Promise((ok) => {
    const c = criar();
    Object.assign(c, { title: titulo, step: passo, totalSteps: total, ignoreFocusOut: true, ...resto });
    if (passo > 1) c.buttons = [vscode.QuickInputButtons.Back];
    let resposta = SAIR;
    const fim = (r) => { resposta = r; c.hide(); };
    c.onDidTriggerButton((b) => { if (b === vscode.QuickInputButtons.Back) fim(VOLTAR); });
    c.onDidAccept(() => { const r = aoAceitar(c); if (r !== undefined) fim(r); });
    c.onDidHide(() => { c.dispose(); ok(resposta); });
    preparar?.(c);
    c.show();
  });
}
const separador = (label) => ({ label, kind: vscode.QuickPickItemKind.Separator });

function itensDeTipo(tipos, sugeridos, recentes) {
  const item = (x) => ({ label: `${x.emoji}  ${x[idioma()]}`, description: `${x.tipo} ${x.busca}`.trim(), tipo: x });
  const vistos = new Set();
  const grupo = (nome, lista) => {
    const novos = lista.filter((x) => x && !vistos.has(x.id));
    novos.forEach((x) => vistos.add(x.id));
    return novos.length ? [separador(nome), ...novos.map(item)] : [];
  };
  return [
    ...grupo(t("Pelos arquivos mudados", "From the changed files"), sugeridos),
    ...grupo(t("Usados há pouco", "Recently used"), recentes.map((id) => tipos.find((x) => x.id === id))),
    ...grupo(t("Todos", "All"), tipos),
  ];
}

function escolherTipo(contexto, extra = {}) {
  return etapa(() => vscode.window.createQuickPick(), {
    titulo: t("Tipo da mudança", "Type of change"), passo: 1, total: 1,
    placeholder: t("O que esta mudança é? Digite para procurar", "What is this change? Type to search"),
    matchOnDescription: true, ...extra,
    items: itensDeTipo(contexto.projeto.tipos, contexto.sugeridos, contexto.recentes),
  }, (c) => c.selectedItems[0]?.tipo);
}

function perguntarEscopo(ctx, d, passo, total) {
  const nenhum = { label: t("Sem escopo", "No scope"), valor: "" };
  const base = ctx.escopos.map((e) => ({ label: e, valor: e }));
  const lista = ctx.projeto.escopoObrigatorio ? base : [nenhum, ...base];
  return etapa(() => vscode.window.createQuickPick(), {
    titulo: t("Escopo: que parte mudou?", "Scope: which part changed?"), passo, total,
    placeholder: t("Escolha ou digite um novo", "Pick one or type a new one"), items: lista,
  }, (c) => c.selectedItems[0]?.valor, (c) => {
    const atual = lista.find((i) => i.valor === d.escopo);
    if (atual) c.activeItems = [atual];
    // Lista fechada pelo projeto não aceita escopo novo.
    if (ctx.projeto.escopoObrigatorio && base.length) return;
    c.onDidChangeValue((v) => {
      const novo = v.trim().replace(/[()\s]+/g, "-");
      c.items = novo && !lista.some((i) => i.valor === novo) ? [...lista, { label: novo, description: t("novo", "new"), valor: novo, alwaysShow: true }] : lista;
    });
  });
}

function perguntarTexto({ titulo, dica, valor, passo, total, obrigatorio, contar }) {
  const avisar = (c) => {
    c.validationMessage = undefined;
    if (contar) c.prompt = contar(c.value) || dica;
  };
  return etapa(() => vscode.window.createInputBox(), { titulo, passo, total, prompt: dica, value: valor ?? "" }, (c) => {
    if (obrigatorio && !c.value.trim()) { c.validationMessage = t("Escreva alguma coisa.", "Write something."); return undefined; }
    return c.value.trim();
  }, (c) => { avisar(c); c.onDidChangeValue(() => avisar(c)); });
}

/** @returns {Promise<{mensagem: string, acao: "caixa"|"commit"}|undefined>} */
async function montarMensagem(ctx, inicial = {}) {
  const d = { ...inicial };
  const { projeto } = ctx;
  const etapas = [
    async (p, n) => {
      const r = await escolherTipo(ctx, { passo: p, total: n });
      if (typeof r !== "symbol") d.tipo = r;
      return r;
    },
    async (p, n) => { const r = await perguntarEscopo(ctx, d, p, n); if (typeof r !== "symbol") d.escopo = r; return r; },
    async (p, n) => {
      const r = await perguntarTexto({
        titulo: t("Resumo", "Summary"), dica: t("Uma linha, sem ponto no fim", "One line, no trailing period"), valor: d.assunto, passo: p, total: n, obrigatorio: true,
        contar: (v) => {
          const sobra = projeto.limite - [...N.cabecalho({ ...d, assunto: v }, projeto.formato)].length;
          return sobra < 0 ? t(`${-sobra} letra(s) além do limite de ${projeto.limite}`, `${-sobra} character(s) over the ${projeto.limite} limit`)
            : t(`Uma linha, sem ponto no fim. Restam ${sobra} letras`, `One line, no trailing period. ${sobra} characters left`);
        },
      });
      if (typeof r !== "symbol") d.assunto = r.replace(/([^.])\.$/, "$1");
      return r;
    },
    ...(cfg("perguntarCorpo", true) ? [async (p, n) => {
      const r = await perguntarTexto({ titulo: t("Detalhes (opcional)", "Details (optional)"), dica: t("Por que mudou? Use \\n para pular linha. Enter vazio segue", "Why did it change? Use \\n for a new line. Empty to skip"), valor: d.corpoBruto, passo: p, total: n });
      if (typeof r !== "symbol") { d.corpoBruto = r; d.corpo = r.replace(/\\n/g, "\n"); }
      return r;
    }] : []),
    ...(cfg("perguntarQuebra", true) ? [async (p, n) => {
      const r = await perguntarTexto({ titulo: t("Quebra compatibilidade? (opcional)", "Breaking change? (optional)"), dica: t("Se quem usa precisa mudar algo, diga o quê. Enter vazio segue", "If users must change something, say what. Empty to skip"), valor: d.quebra, passo: p, total: n });
      if (typeof r !== "symbol") d.quebra = r;
      return r;
    }] : []),
    ...(cfg("perguntarReferencia", true) ? [async (p, n) => {
      const r = await perguntarTexto({ titulo: t("Tarefa ligada (opcional)", "Related issue (optional)"), dica: t("Exemplo: Closes #12", "Example: Closes #12"), valor: d.referencia, passo: p, total: n });
      if (typeof r !== "symbol") d.referencia = r;
      return r;
    }] : []),
    async (p, n) => {
      const mensagem = N.montar(d, { formato: projeto.formato });
      const [topo, ...outras] = mensagem.split("\n").filter(Boolean);
      return etapa(() => vscode.window.createQuickPick(), {
        titulo: topo, passo: p, total: n, placeholder: outras.join(" · ") || t("O que fazer com a mensagem?", "What to do with the message?"),
        items: [
          { label: t("$(edit) Colocar na caixa de mensagem", "$(edit) Put it in the message box"), acao: "caixa" },
          { label: t("$(check) Fazer o commit agora", "$(check) Commit now"), description: ctx.resumoDosArquivos, acao: "commit" },
        ],
      }, (c) => (c.selectedItems[0] ? { mensagem, acao: c.selectedItems[0].acao, tipo: d.tipo } : undefined));
    },
  ];
  for (let i = 0; i < etapas.length;) {
    const r = await etapas[i](i + 1, etapas.length);
    if (r === SAIR) return undefined;
    if (r === VOLTAR) { i = Math.max(0, i - 1); continue; }
    if (i === etapas.length - 1) return r;
    i++;
  }
  return undefined;
}

/** Tudo o que as perguntas precisam saber do repositório. */
async function lerContexto(repo, projeto, estado) {
  const arquivos = G.mudancas(repo);
  const historico = await G.historico(repo, undefined, 200);
  const usados = historico.map((c) => N.analisar(c.assunto, projeto.tipos).escopo).filter(Boolean);
  const n = arquivos.length, preparados = repo.state.indexChanges.length > 0;
  return {
    projeto, historico,
    sugeridos: N.sugerir(arquivos, projeto.tipos),
    recentes: estado.get("recentes", []),
    escopos: projeto.escopos.length ? projeto.escopos : N.escoposPossiveis(arquivos, usados),
    resumoDosArquivos: n ? t(`${n} arquivo(s) ${preparados ? "preparado(s)" : "sem preparar"}`, `${n} ${preparados ? "staged" : "unstaged"} file(s)`) : t("nenhum arquivo mudado", "no changed files"),
  };
}

module.exports = { SAIR, escolherTipo, lerContexto, montarMensagem };
