"use strict";
const vscode = require("vscode");
const path = require("node:path");
const { execFile } = require("node:child_process");
const { t } = require("./textos");

/** Códigos de estado da API do Git do VS Code. */
const NOVO = new Set([1, 7, 9]), APAGADO = new Set([2, 6]), MOVIDO = new Set([3, 4, 10]);

async function abrirApi() {
  const ext = vscode.extensions.getExtension("vscode.git");
  const exportado = ext && (ext.isActive ? ext.exports : await ext.activate());
  if (!exportado?.enabled) {
    vscode.window.showErrorMessage(t("A extensão Git do VS Code está desligada.", "The VS Code Git extension is disabled."));
    return undefined;
  }
  const api = exportado.getAPI(1);
  if (api.state !== "initialized") {
    await new Promise((ok) => { const s = api.onDidChangeState((e) => { if (e === "initialized") { s.dispose(); ok(); } }); setTimeout(ok, 5000); });
  }
  return api;
}

/** O repositório do botão clicado, o do arquivo aberto, o único, ou o escolhido. */
async function escolherRepositorio(origem) {
  const api = await abrirApi();
  if (!api) return undefined;
  if (!api.repositories.length) {
    vscode.window.showWarningMessage(t("Abra uma pasta com um repositório Git.", "Open a folder with a Git repository."));
    return undefined;
  }
  const raiz = origem?.rootUri?.toString();
  const achado = raiz && api.repositories.find((r) => r.rootUri.toString() === raiz);
  if (achado) return achado;
  if (api.repositories.length === 1) return api.repositories[0];
  const selecionados = api.repositories.filter((r) => r.ui?.selected);
  if (selecionados.length === 1) return selecionados[0];
  const op = await vscode.window.showQuickPick(
    api.repositories.map((repo) => ({ label: vscode.workspace.asRelativePath(repo.rootUri, true), description: repo.state.HEAD?.name, repo })),
    { placeHolder: t("Em qual repositório?", "Which repository?") });
  return op?.repo;
}

/** Arquivos mudados: os preparados, se houver; senão, todos. */
function mudancas(repo) {
  const s = repo.state;
  const lista = s.indexChanges.length ? s.indexChanges : [...s.workingTreeChanges, ...(s.untrackedChanges ?? [])];
  return lista.map((c) => ({
    caminho: path.relative(repo.rootUri.fsPath, (c.renameUri ?? c.uri).fsPath).split(path.sep).join("/"),
    estado: NOVO.has(c.status) ? "novo" : APAGADO.has(c.status) ? "apagado" : MOVIDO.has(c.status) ? "movido" : "mudado",
  }));
}

/** Roda o git do próprio VS Code. Devolve o texto, ou rejeita com a mensagem do git. */
async function git(repo, args) {
  const api = await abrirApi();
  return new Promise((ok, erro) => execFile(api?.git?.path || "git", args,
    { cwd: repo.rootUri.fsPath, maxBuffer: 32 * 1024 * 1024, timeout: 20000 },
    (falha, saida, texto) => (falha ? erro(new Error((texto || falha.message).trim())) : ok(saida))));
}

async function ultimaTag(repo) {
  try { return (await git(repo, ["describe", "--tags", "--abbrev=0", "--match", "*[0-9].*"])).trim(); } catch { return ""; }
}

async function historico(repo, faixa, maximo = 500) {
  const f = "%H%x1f%h%x1f%an <%ae>%x1f%s%x1f%b%x1e";
  try {
    const s = await git(repo, ["log", `--max-count=${maximo}`, `--format=${f}`, ...(faixa ? [faixa] : []), "--"]);
    return s.split("\x1e").map((x) => x.replace(/^\n/, "")).filter(Boolean).map((x) => {
      const [hash, curto, autor, assunto, corpo] = x.split("\x1f");
      return { hash, curto, autor, assunto, corpo: (corpo || "").trim() };
    });
  } catch { return []; } // repositório sem commit nenhum
}

/** O endereço de um commit no GitHub, GitLab ou Bitbucket, sem usuário nem senha. */
function enderecoDoCommit(repo) {
  const remoto = repo.state.remotes.find((r) => r.name === "origin") ?? repo.state.remotes[0];
  const url = remoto?.fetchUrl ?? "";
  const m = /^(?:https?:\/\/(?:[^@/]+@)?|(?:ssh:\/\/)?git@)([^/:]+)(?::\d+)?[/:](.+?)(?:\.git)?\/?$/.exec(url);
  if (!m || !/github|gitlab|bitbucket/.test(m[1])) return undefined;
  const meio = m[1].includes("gitlab") ? "/-/commit/" : m[1].includes("bitbucket") ? "/commits/" : "/commit/";
  return (hash) => `https://${m[1]}/${m[2]}${meio}${hash}`;
}

module.exports = { abrirApi, enderecoDoCommit, escolherRepositorio, git, historico, mudancas, ultimaTag };
