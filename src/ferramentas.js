"use strict";
const vscode = require("vscode");
const N = require("./nucleo");
const G = require("./git");
const { ARQUIVO, MODELO, lerProjeto } = require("./projeto");
const { idioma, t } = require("./textos");

const abrir = async (content, language = "markdown") =>
  vscode.window.showTextDocument(await vscode.workspace.openTextDocument({ content, language }), { preview: false });
const existe = async (uri) => { try { await vscode.workspace.fs.stat(uri); return true; } catch { return false; } };
const hoje = () => { const d = new Date(), p = (n) => String(n).padStart(2, "0"); return idioma() === "pt" ? `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}` : `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

async function desdeATag(repo) {
  const tag = await G.ultimaTag(repo);
  return { tag, commits: await G.historico(repo, tag ? `${tag}..HEAD` : undefined, 2000) };
}

async function gerarChangelog(repo) {
  const { tipos } = await lerProjeto(repo);
  const { tag, commits } = await desdeATag(repo);
  if (!commits.length) return void vscode.window.showInformationMessage(tag ? t(`Nada novo desde ${tag}.`, `Nothing new since ${tag}.`) : t("Ainda não há commits.", "No commits yet."));
  const versao = N.proximaVersao(tag, commits, tipos) || t("A publicar", "Unreleased");
  const texto = N.changelog(commits, tipos, { titulo: `${versao.replace(/^v/, "")} (${hoje()})`, idioma: idioma(), linkDoCommit: G.enderecoDoCommit(repo) });
  const uri = vscode.Uri.joinPath(repo.rootUri, "CHANGELOG.md");
  if (!(await existe(uri))) return void abrir(`# ${t("Mudanças", "Changelog")}\n\n${texto}`);
  const doc = await vscode.workspace.openTextDocument(uri);
  // Entra acima da primeira versão. Fica sem salvar, para a pessoa revisar.
  const linhas = doc.getText().split(/\r?\n/);
  const i = linhas.findIndex((l) => l.startsWith("## "));
  const editor = await vscode.window.showTextDocument(doc);
  const pos = i < 0 ? doc.lineAt(doc.lineCount - 1).range.end : new vscode.Position(i, 0);
  await editor.edit((e) => e.insert(pos, i < 0 ? `\n\n${texto}` : `${texto}\n`));
  editor.revealRange(new vscode.Range(pos, pos), vscode.TextEditorRevealType.AtTop);
}

async function proximaVersao(repo) {
  const { tipos } = await lerProjeto(repo);
  const { tag, commits } = await desdeATag(repo);
  const versao = N.proximaVersao(tag, commits, tipos);
  if (!versao) return void vscode.window.showInformationMessage(t(`Nenhuma mudança desde ${tag || "o começo"} pede versão nova.`, `No change since ${tag || "the beginning"} needs a new version.`));
  const criar = t("Criar a tag", "Create the tag"), notas = t("Ver as mudanças", "See the changes");
  const r = await vscode.window.showInformationMessage(t(`Próxima versão: ${versao}`, `Next version: ${versao}`), {
    modal: true, detail: t(`${commits.length} commit(s) desde ${tag || "o começo"}. A tag fica só no seu computador até você enviar.`, `${commits.length} commit(s) since ${tag || "the beginning"}. The tag stays local until you push it.`),
  }, criar, notas);
  if (r === notas) return void gerarChangelog(repo);
  if (r !== criar) return;
  await G.git(repo, ["tag", "-a", versao, "-m", versao]);
  vscode.window.showInformationMessage(t(`Tag ${versao} criada. Para enviar: git push origin ${versao}`, `Tag ${versao} created. To push it: git push origin ${versao}`));
}

async function relatorio(repo) {
  const { tipos, limite, exigirTipo } = await lerProjeto(repo);
  const commits = (await G.historico(repo, undefined, 1000)).filter((c) => !/^Merge /.test(c.assunto));
  if (!commits.length) return void vscode.window.showInformationMessage(t("Ainda não há commits.", "No commits yet."));
  const contar = (chave) => { const m = new Map(); for (const c of commits) { const k = chave(c); if (k) m.set(k, (m.get(k) || 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]); };
  const lido = new Map(commits.map((c) => [c, N.analisar(c.assunto, tipos)]));
  const com = commits.filter((c) => lido.get(c).tipo).length;
  const limpo = (s) => String(s).replace(/\|/g, "\\|");
  const tabela = (a, linhas) => `| ${a} | Commits | % |\n|---|---:|---:|\n${linhas.map(([k, n]) => `| ${limpo(k)} | ${n} | ${Math.round((n / commits.length) * 100)} |`).join("\n")}`;
  const ruins = commits.map((c) => [c, N.validar(c.assunto, tipos, { limite, exigirTipo })]).filter(([, p]) => p.length).slice(0, 15);
  const { frase } = require("./avisos");
  const escopos = contar((c) => lido.get(c).escopo).slice(0, 10);
  const partes = [
    `# ${t("Relatório de commits", "Commit report")}`,
    t(`${commits.length} commits lidos. ${com} (${Math.round((com / commits.length) * 100)}%) dizem o tipo da mudança.`, `${commits.length} commits read. ${com} (${Math.round((com / commits.length) * 100)}%) state the change type.`),
    `## ${t("Por tipo", "By type")}\n\n${tabela(t("Tipo", "Type"), contar((c) => lido.get(c).tipo || t("sem tipo", "no type")))}`,
    escopos.length ? `## ${t("Por escopo", "By scope")}\n\n${tabela(t("Escopo", "Scope"), escopos)}` : "",
    `## ${t("Por pessoa", "By person")}\n\n${tabela(t("Pessoa", "Person"), contar((c) => c.autor.replace(/ <.*/, "")).slice(0, 10))}`,
    ruins.length ? `## ${t("Mensagens a melhorar", "Messages to improve")}\n\n${ruins.map(([c, p]) => `- \`${c.curto}\` ${c.assunto}: ${p.map(frase).join("; ")}`).join("\n")}` : "",
  ];
  await abrir(`${partes.filter(Boolean).join("\n\n")}\n`);
}

const MARCA = "# emoji-commits:";
async function gancho(repo) {
  // Respeita core.hooksPath e worktrees. Caminho relativo é a partir da raiz.
  const local = (await G.git(repo, ["rev-parse", "--git-path", "hooks/commit-msg"])).trim();
  const path = require("node:path"), fs = require("node:fs/promises");
  const alvo = path.resolve(repo.rootUri.fsPath, local);
  const atual = await fs.readFile(alvo, "utf8").catch(() => null);
  if (atual !== null && !atual.includes(MARCA)) {
    return void vscode.window.showWarningMessage(t("Este repositório já tem um gancho commit-msg de outra ferramenta. Não mexi nele.", "This repository already has a commit-msg hook from another tool. It was left untouched."));
  }
  const ligar = t("Ligar", "Turn on"), atualizar = t("Atualizar", "Update"), desligar = t("Desligar", "Turn off");
  const r = await vscode.window.showInformationMessage(
    t("Conferir a mensagem também fora do VS Code?", "Check messages outside VS Code too?"),
    { modal: true, detail: t(`Um gancho do Git recusa commit sem tipo, inclusive no terminal. Fica em ${local} e vale só neste computador.`, `A Git hook rejects commits without a type, including in the terminal. It lives in ${local} and only affects this computer.`) },
    ...(atual === null ? [ligar] : [atualizar, desligar]));
  if (!r) return;
  if (r === desligar) { await fs.unlink(alvo); return void vscode.window.showInformationMessage(t("Gancho desligado.", "Hook removed.")); }
  const { tipos } = await lerProjeto(repo);
  await fs.mkdir(path.dirname(alvo), { recursive: true });
  await fs.writeFile(alvo, N.gancho(tipos, t("Mensagem sem o tipo da mudança. Exemplo:", "The message has no change type. Example:")), { mode: 0o755 });
  await fs.chmod(alvo, 0o755);
  vscode.window.showInformationMessage(t("Gancho ligado. Para pular uma vez: git commit --no-verify", "Hook installed. To skip once: git commit --no-verify"));
}

async function criarArquivo(repo) {
  const uri = vscode.Uri.joinPath(repo.rootUri, ARQUIVO);
  if (!(await existe(uri))) await vscode.workspace.fs.writeFile(uri, Buffer.from(`${JSON.stringify(MODELO, null, 2)}\n`));
  await vscode.window.showTextDocument(uri);
}

/** Coautores vêm de quem já fez commit aqui. */
async function coautores(repo) {
  const eu = (await G.git(repo, ["config", "user.email"]).catch(() => "")).trim().toLowerCase();
  const vistos = new Map();
  for (const c of await G.historico(repo, undefined, 1000)) {
    const email = /<(.*)>/.exec(c.autor)?.[1]?.toLowerCase();
    if (email && email !== eu && !vistos.has(email)) vistos.set(email, c.autor);
  }
  if (!vistos.size) return void vscode.window.showInformationMessage(t("Só você fez commits neste repositório até agora.", "Only you have committed to this repository so far."));
  const r = await vscode.window.showQuickPick([...vistos.values()].map((a) => ({ label: a.replace(/ <.*/, ""), description: a.replace(/^.* </, "").slice(0, -1), autor: a })),
    { canPickMany: true, matchOnDescription: true, placeHolder: t("Quem fez isto com você?", "Who did this with you?") });
  if (!r?.length) return;
  const atual = repo.inputBox.value.trimEnd();
  const novas = r.map((x) => `Co-authored-by: ${x.autor}`).filter((l) => !atual.includes(l));
  if (!novas.length) return;
  // Os rodapés do Git precisam ficar juntos, sem linha vazia no meio.
  const junto = /\n[\w-]+: .+$/.test(atual) && /^[\w-]+: /.test(atual.split("\n").pop());
  repo.inputBox.value = `${atual}${junto ? "\n" : "\n\n"}${novas.join("\n")}`;
}

module.exports = { coautores, criarArquivo, gancho, gerarChangelog, proximaVersao, relatorio };
