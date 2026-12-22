"use strict";
const vscode = require("vscode");
const N = require("./nucleo");
const G = require("./git");
const A = require("./assistente");
const F = require("./ferramentas");
const avisos = require("./avisos");
const { lerProjeto } = require("./projeto");
const { cfg, t } = require("./textos");

/** @param {vscode.ExtensionContext} contexto */
function activate(contexto) {
  const estado = contexto.globalState;
  const lembrar = (tipo) => estado.update("recentes", [tipo.id, ...estado.get("recentes", []).filter((x) => x !== tipo.id)].slice(0, 4));

  /** Commita o que está preparado; sem nada preparado, pergunta antes de levar tudo. */
  async function commitar(repo, mensagem) {
    const projeto = await lerProjeto(repo);
    const problemas = N.validar(mensagem, projeto.tipos, projeto);
    if (!mensagem.trim()) return void vscode.window.showWarningMessage(t("Escreva a mensagem primeiro.", "Write the message first."));
    if (problemas.some((p) => p.grave)) {
      const assim = t("Fazer o commit assim mesmo", "Commit anyway");
      const r = await vscode.window.showWarningMessage(problemas.map(avisos.frase).join("\n"), { modal: true }, assim);
      if (r !== assim) return;
    }
    let all = false;
    if (!repo.state.indexChanges.length) {
      const n = G.mudancas(repo).length;
      if (!n) return void vscode.window.showInformationMessage(t("Não há nada mudado para guardar.", "There is nothing to commit."));
      const sim = t("Incluir tudo", "Include everything");
      const r = await vscode.window.showWarningMessage(t(`Nenhum arquivo está preparado. Incluir os ${n} mudados?`, `No files are staged. Include all ${n} changed files?`), { modal: true }, sim);
      if (r !== sim) return;
      all = true;
    }
    if (all) await G.git(repo, ["add", "-A"]);
    await repo.commit(mensagem);
    repo.inputBox.value = "";
    vscode.window.setStatusBarMessage(t("$(check) Commit feito", "$(check) Committed"), 4000);
  }

  async function assistente(repo) {
    const projeto = await lerProjeto(repo);
    const ctx = await A.lerContexto(repo, projeto, estado);
    const a = N.analisar(repo.inputBox.value, projeto.tipos);
    const ref = cfg("referenciaDoRamo", true) ? N.referenciaDoRamo(repo.state.HEAD?.name) : "";
    const r = await A.montarMensagem(ctx, { assunto: a.assunto, escopo: a.escopo, corpoBruto: a.corpo.replace(/\n/g, "\\n"), corpo: a.corpo, referencia: ref ? `Refs ${ref}` : "" });
    if (!r) return;
    await lembrar(r.tipo);
    repo.inputBox.value = r.mensagem;
    if (r.acao === "commit") await commitar(repo, r.mensagem);
    else await vscode.commands.executeCommand("workbench.view.scm");
  }

  async function emojiRapido(repo) {
    const projeto = await lerProjeto(repo);
    const tipo = await A.escolherTipo(await A.lerContexto(repo, projeto, estado));
    if (typeof tipo === "symbol") return;
    await lembrar(tipo);
    repo.inputBox.value = N.trocarTipo(repo.inputBox.value, tipo, projeto.tipos, projeto.formato);
    await vscode.commands.executeCommand("workbench.view.scm");
  }

  async function reaproveitar(repo) {
    const lista = await G.historico(repo, undefined, 100);
    if (!lista.length) return void vscode.window.showInformationMessage(t("Ainda não há commits.", "No commits yet."));
    const r = await vscode.window.showQuickPick(lista.map((c) => ({ label: c.assunto, description: c.curto, detail: c.corpo.split("\n")[0], c })),
      { placeHolder: t("Usar a mensagem de qual commit?", "Reuse the message of which commit?"), matchOnDetail: true });
    if (r) repo.inputBox.value = r.c.corpo ? `${r.c.assunto}\n\n${r.c.corpo}` : r.c.assunto;
  }

  /** Reescreve só a mensagem do último commit, e só se ele ainda não foi enviado. */
  async function corrigirUltimo(repo) {
    const [ultimo] = await G.historico(repo, undefined, 1);
    if (!ultimo) return void vscode.window.showInformationMessage(t("Ainda não há commits.", "No commits yet."));
    const remotos = await G.git(repo, ["branch", "-r", "--contains", ultimo.hash]).catch(() => "");
    if (remotos.trim()) return void vscode.window.showWarningMessage(t("O último commit já foi enviado. Mudar a mensagem obrigaria a forçar o envio.", "The last commit was already pushed. Changing its message would require a force push."));
    const projeto = await lerProjeto(repo);
    const a = N.analisar(`${ultimo.assunto}\n${ultimo.corpo}`, projeto.tipos);
    const tipo = await A.escolherTipo(await A.lerContexto(repo, projeto, estado), { titulo: ultimo.assunto });
    if (typeof tipo === "symbol") return;
    const nova = await vscode.window.showInputBox({ title: t("Nova mensagem do último commit", "New message for the last commit"), ignoreFocusOut: true, value: N.cabecalho({ tipo, escopo: a.escopo, quebra: a.quebra, assunto: a.assunto }, projeto.formato) });
    if (!nova?.trim()) return;
    // --only sem caminhos: o preparado não entra. --allow-empty: o último pode ser vazio.
    await G.git(repo, ["commit", "--amend", "--only", "--allow-empty", "--cleanup=whitespace", "-m", ultimo.corpo ? `${nova.trim()}\n\n${ultimo.corpo}` : nova.trim()]);
    await repo.status?.();
    vscode.window.showInformationMessage(t("Mensagem trocada.", "Message changed."));
  }

  async function emojiNoEditor() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return void vscode.window.showInformationMessage(t("Abra um arquivo primeiro.", "Open a file first."));
    const projeto = await lerProjeto();
    const tipo = await A.escolherTipo({ projeto, sugeridos: [], recentes: estado.get("recentes", []) }, { titulo: "Emoji" });
    if (typeof tipo !== "symbol") await editor.edit((e) => editor.selections.forEach((s) => e.replace(s, tipo.emoji)));
  }

  /** Correção rápida: funciona na caixa de mensagem e no COMMIT_EDITMSG. */
  async function tipoNoTexto(uri) {
    const doc = vscode.workspace.textDocuments.find((d) => d.uri.toString() === uri?.toString());
    if (!doc) return;
    const projeto = await projetoDoDocumento(doc);
    const tipo = await A.escolherTipo({ projeto, sugeridos: [], recentes: estado.get("recentes", []) });
    if (typeof tipo === "symbol") return;
    const linha = doc.lineAt(0), edicao = new vscode.WorkspaceEdit();
    edicao.replace(uri, linha.range, N.trocarTipo(linha.text, tipo, projeto.tipos, projeto.formato));
    await vscode.workspace.applyEdit(edicao);
  }

  async function projetoDoDocumento(doc) {
    const api = vscode.extensions.getExtension("vscode.git")?.exports?.getAPI?.(1);
    const caminho = doc.uri.path;
    const repos = api?.repositories ?? [];
    // A caixa de mensagem não diz de qual repositório é: casa pelo texto dela.
    const repo = repos.length === 1 ? repos[0]
      : repos.find((r) => caminho.startsWith(`${r.rootUri.path}/`)) ?? repos.find((r) => doc.languageId === "scminput" && r.inputBox.value === doc.getText());
    return lerProjeto(repo);
  }

  const comRepo = (acao) => async (origem) => {
    try {
      const repo = await G.escolherRepositorio(origem);
      if (repo) await acao(repo);
    } catch (e) {
      vscode.window.showErrorMessage(`Emoji Commits: ${e.stderr?.trim() || e.message}`);
    }
  };
  const comandos = {
    "extension.the-best-commited-for-vscode": comRepo(emojiRapido),
    "emojiCommits.assistente": comRepo(assistente),
    "emojiCommits.commitar": comRepo((r) => commitar(r, r.inputBox.value)),
    "emojiCommits.reaproveitar": comRepo(reaproveitar),
    "emojiCommits.corrigirUltimo": comRepo(corrigirUltimo),
    "emojiCommits.coautores": comRepo(F.coautores),
    "emojiCommits.changelog": comRepo(F.gerarChangelog),
    "emojiCommits.proximaVersao": comRepo(F.proximaVersao),
    "emojiCommits.relatorio": comRepo(F.relatorio),
    "emojiCommits.gancho": comRepo(F.gancho),
    "emojiCommits.arquivoDoProjeto": comRepo(F.criarArquivo),
    "emojiCommits.emojiNoEditor": emojiNoEditor,
    "emojiCommits.tipoNoTexto": tipoNoTexto,
  };
  for (const [nome, acao] of Object.entries(comandos)) contexto.subscriptions.push(vscode.commands.registerCommand(nome, acao));
  avisos.ligar(contexto, projetoDoDocumento);
}

module.exports = { activate, deactivate() {} };
