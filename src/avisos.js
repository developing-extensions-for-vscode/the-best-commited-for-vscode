"use strict";
const vscode = require("vscode");
const N = require("./nucleo");
const { cfg, idioma, t } = require("./textos");

const ONDE = [{ language: "scminput" }, { language: "git-commit" }];
const ehMensagem = (doc) => doc.languageId === "scminput" || doc.languageId === "git-commit";

const FRASES = {
  "sem-tipo": () => t("Falta o tipo da mudança no começo (exemplo: ✨ feat: ...)", "The change type is missing at the start (example: ✨ feat: ...)"),
  "sem-assunto": () => t("Falta dizer o que mudou", "Say what changed"),
  longo: (d) => t(`A primeira linha tem ${d.letras} letras; o limite é ${d.limite}`, `The first line has ${d.letras} characters; the limit is ${d.limite}`),
  ponto: () => t("O resumo não leva ponto no fim", "No period at the end of the summary"),
  "sem-linha-vazia": () => t("Deixe uma linha vazia entre o resumo e os detalhes", "Leave a blank line between the summary and the body"),
};
const frase = (p) => FRASES[p.codigo](p.dados);

/** Avisos, autocompletar e correções dentro da caixa de mensagem e do COMMIT_EDITMSG. */
function ligar(contexto, projetoDe) {
  const colecao = vscode.languages.createDiagnosticCollection("emoji-commits");
  const espera = new Map();
  const conferir = async (doc) => {
    if (!ehMensagem(doc)) return;
    if (!cfg("avisos", true)) { colecao.delete(doc.uri); return; }
    const projeto = await projetoDe(doc);
    if (doc.isClosed) return;
    colecao.set(doc.uri, N.validar(doc.getText(), projeto.tipos, projeto).map((p) => {
      const d = new vscode.Diagnostic(new vscode.Range(p.linha, p.inicio, p.linha, p.fim), frase(p), p.grave ? vscode.DiagnosticSeverity.Warning : vscode.DiagnosticSeverity.Information);
      d.source = "Emoji Commits"; d.code = p.codigo;
      return d;
    }));
  };
  const agendar = (doc) => {
    if (!ehMensagem(doc)) return;
    const chave = doc.uri.toString();
    clearTimeout(espera.get(chave));
    espera.set(chave, setTimeout(() => { espera.delete(chave); conferir(doc).catch(() => {}); }, 250));
  };
  const todos = () => vscode.workspace.textDocuments.forEach(agendar);

  contexto.subscriptions.push(colecao,
    { dispose: () => espera.forEach((x) => clearTimeout(x)) },
    vscode.workspace.onDidOpenTextDocument(agendar),
    vscode.workspace.onDidChangeTextDocument((e) => agendar(e.document)),
    vscode.workspace.onDidCloseTextDocument((d) => colecao.delete(d.uri)),
    vscode.workspace.onDidChangeConfiguration((e) => { if (e.affectsConfiguration("emojiCommits")) todos(); }),
    vscode.languages.registerCompletionItemProvider(ONDE, {
      async provideCompletionItems(doc, pos) {
        const antes = doc.lineAt(pos.line).text.slice(0, pos.character);
        if (pos.line !== 0 || !/^:?[\p{L}-]*$/u.test(antes)) return undefined;
        const projeto = await projetoDe(doc);
        const faixa = new vscode.Range(0, 0, 0, pos.character);
        return projeto.tipos.map((x, i) => {
          const item = new vscode.CompletionItem({ label: `${x.emoji} ${x.tipo}`, description: x[idioma()] }, vscode.CompletionItemKind.Event);
          const topo = N.cabecalho({ tipo: x, assunto: "" }, projeto.formato).trimEnd();
          item.insertText = `${topo} `;
          item.filterText = `${antes.startsWith(":") ? ":" : ""}${x.tipo} ${x.id} ${x.pt} ${x.en} ${x.busca}`;
          item.sortText = String(i).padStart(3, "0");
          item.range = faixa;
          return item;
        });
      },
    }, ":"),
    vscode.languages.registerCodeActionsProvider(ONDE, {
      provideCodeActions(doc, _faixa, { diagnostics }) {
        const acoes = [];
        for (const d of diagnostics.filter((x) => x.source === "Emoji Commits")) {
          const nova = (titulo, edicao) => {
            const a = new vscode.CodeAction(titulo, vscode.CodeActionKind.QuickFix);
            a.diagnostics = [d]; a.isPreferred = true;
            if (edicao) { a.edit = new vscode.WorkspaceEdit(); edicao(a.edit); }
            acoes.push(a);
            return a;
          };
          if (d.code === "ponto") nova(t("Tirar o ponto", "Remove the period"), (e) => e.delete(doc.uri, d.range));
          if (d.code === "sem-linha-vazia") nova(t("Pôr a linha vazia", "Add the blank line"), (e) => e.insert(doc.uri, d.range.start, "\n"));
          if (d.code === "sem-tipo") nova(t("Escolher o tipo", "Pick the type")).command = { command: "emojiCommits.tipoNoTexto", title: "", arguments: [doc.uri] };
        }
        return acoes;
      },
    }, { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }));
  todos();
  return colecao;
}

module.exports = { frase, ligar };
