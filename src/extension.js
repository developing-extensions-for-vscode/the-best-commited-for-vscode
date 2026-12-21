const vscode = require("vscode");
const tipos = require("./tipos.json");

/** Repositório do painel em que o botão foi clicado; sem clique, o único aberto ou o escolhido na lista. */
async function repositorio(api, origem) {
  const raiz = origem?.rootUri?.toString();
  const achado = raiz && api.repositories.find((r) => r.rootUri.toString() === raiz);
  if (achado || api.repositories.length < 2) return achado || api.repositories[0];
  const op = await vscode.window.showQuickPick(
    api.repositories.map((repo) => ({ label: vscode.workspace.asRelativePath(repo.rootUri, true), repo })),
    { placeHolder: "Em qual repositório?" },
  );
  return op?.repo;
}

async function escolher(origem) {
  const git = vscode.extensions.getExtension("vscode.git");
  if (!git) return vscode.window.showErrorMessage("A extensão Git do VS Code está desligada.");
  const api = (git.isActive ? git.exports : await git.activate()).getAPI(1);
  if (!api.repositories.length) return vscode.window.showWarningMessage("Abra uma pasta com um repositório Git.");
  const repo = await repositorio(api, origem);
  if (!repo) return;
  const op = await vscode.window.showQuickPick(
    tipos.map((t) => ({ label: `${t.emoji} ${t.texto}`, description: t.descricao, tipo: t })),
    { placeHolder: "Que tipo de mudança é esta?", matchOnDescription: true },
  );
  if (!op) return;
  await vscode.commands.executeCommand("workbench.view.scm");
  repo.inputBox.value = `${op.tipo.emoji} ${op.tipo.texto}: ${repo.inputBox.value}`;
}

function activate(context) {
  context.subscriptions.push(vscode.commands.registerCommand("extension.the-best-commited-for-vscode", escolher));
}

module.exports = { activate, deactivate() {} };
