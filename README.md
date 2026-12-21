<p align="center">
  <img src="Logo.png" alt="Logo Emoji Commits" width="128">
</p>

<h1 align="center">Emoji Commits</h1>

<p align="center">Escolha o tipo da mudança e a mensagem de commit já sai com o emoji certo.</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=EstevamSouza.the-best-commited-for-vscode"><img alt="Visual Studio Marketplace" src="https://img.shields.io/badge/Marketplace-0.0.4-0078D4"></a>
  <a href="https://github.com/estevam5s/the-best-commited-for-vscode/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/estevam5s/the-best-commited-for-vscode/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="VS Code" src="https://img.shields.io/badge/VS%20Code-1.40.0%2B-2C2C32">
  <img alt="Licença MIT" src="https://img.shields.io/badge/licen%C3%A7a-MIT-2C2C32">
</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=EstevamSouza.the-best-commited-for-vscode">Marketplace</a> ·
  <a href="https://lojaextensoes.sysresearch.com.br/itens/EstevamSouza.the-best-commited-for-vscode">Encaixe</a> ·
  <a href="CHANGELOG.md">Mudanças</a> ·
  <a href="https://github.com/estevam5s/the-best-commited-for-vscode/issues">Problemas</a>
</p>

Um botão no painel do Git abre a lista de tipos de commit. A opção escolhida vai para a caixa de mensagem e você só completa o texto.

## Índice

- [Instalação](#instalação)
- [Demonstração](#demonstração)
- [Como usar](#como-usar)
- [Tipos de commit](#tipos-de-commit)
- [Desenvolvimento](#desenvolvimento)
- [Publicação e CI](#publicação-e-ci)
- [Problemas e sugestões](#problemas-e-sugestões)
- [Licença](#licença)

## Instalação

No VS Code, abra o painel de extensões (`Ctrl+Shift+X`), procure por **Emojis Commits** e clique em **Instalar**. Pelo terminal:

```bash
code --install-extension EstevamSouza.the-best-commited-for-vscode
```

Também dá para baixar o `.vsix` nas [releases](https://github.com/estevam5s/the-best-commited-for-vscode/releases) ou na [página da extensão na Encaixe](https://lojaextensoes.sysresearch.com.br/itens/EstevamSouza.the-best-commited-for-vscode) e usar **Instalar do VSIX** no menu do painel de extensões.

## Demonstração

![Emoji Commits em uso](images/emoij-log.gif)

## Como usar

1. Abra o painel **Controle do Código-Fonte**.
2. Clique no ícone da extensão no topo do painel, ou rode `Emoji Commits` na paleta.
3. Escolha o tipo e complete a mensagem.

## Tipos de commit

| Emoji | Texto | Quando usar |
|---|---|---|
| 💥 | new | Add something entirely new |
| 👌 | improve | Improve piece of code like refactoring |
| 🐛 | fix bug | Fix a bug, need I say more? |
| 📖 | doc update | Anything documentation related |
| 🚀 | release new version | Release a new version |
| 🎉 | initial commit | initial commit |
| ✨ | new feature | New Feature in the development |
| ✅ | add test case | Adding tests |
| ✔️ | make a test pass | defined tests passed |
| ⚡ | general update and improvement | general Update |
| 🎨 | improve structure / format of the code | improved formatting and structure |
| 🔒 | security fix | security features added |
| 🔨 | refactoring code production | refactoring code |
| ➖ | removing a dependency or a file in the project on package.json | removing dependency from the project |
| ➕ | Adding a dependency or a file in the project on package.json | adding new dependency for the project |
| 👌 | code review | code review changes |
| 🚧 | work in progress (WIP) | working on specific issue/bug |
| 🚑 | critical hotfix | critical Hotfix |
| 🚀 | deploy new version to production | Deploying stuff |
| 📈 | tracking code | tracking code or analytics |
| ⏪ | reverting changes | Reverting changes |
| 🔀 | merging branch into master or develop | Merging branches |
| 💩 | need to improve | Bad Code / needs improv |
| 📦 | config files or packages added | Changes in config files (package.json,pom.xml) |
| 👽 | code from external source | Update code due to external API changes |
| 🚚 | rename/move files or folders related to the project | Move or rename files |
| 📄 | licence | Add or update license |
| 🍱 | assets | Add or update assets |
| ♿️ | accessibility | Improve accessibility |
| 💡 | commenting | Add or update comments in source code |
| 🗃 | database | Perform database related changes |
| 💬 | text literals | Add or update text and literals |
| 👥 | contributors list | Add or update contributor(s) |
| 🏗 | changes that affect the build system or external dependencies | Make architectural changes |
| 📱 | design | Work on responsive design |
| 📸 | snapshots | Add or update snapshots |
| 🙈 | gitignore ignore files | Add or update a .gitignore file |
| ⚗ | experiment new feature | Experiment new things |
| 🥅 | try catch block added | Catching errors |
| ✏️ | fix typo | Fix typos |
| ⬇️ | dependencies | Downgrade dependencies |
| ⬆️ | dependencies | Upgrade dependencies |
| 👷 | ci/cd for github actions or circleci | Add or update CI build system |
| 💄 | update the UI and style files | Add or update the UI and style files |
| 🗑️ | cleaning code | Removing deprecated code |
| 🔧 | configuration files | Add or update configuration files |
| 💄 | work in progress (WIP) | Work in progress |
| 👓 | need to review | Need code review |
| 💕 | thanks for the code | Thanks for the code |
| 🐛 | bug fix related to the project | Fix a bug |
| 🐞 | bug fix related to the project | Fix a bug |
| 🐳 | docker related | Work about Docker |
| 📝 | documentation related to the project and the code | Add or update documentation |
| 🚸 | UX/UI | Improve user experience / usability |
| 🥶 | cache related to the project | Add or update caching |
| 🏗️ | infrastructure related to the project | Make infrastructure changes |
| 🎶 | audio related to the project | Add or update audio |
| 📹 | video related to the project | Add or update video |
| 🔊 | logging related to the project | Add or update logs |
| 🔇 | logging related to the project | Add or update logs |
| 🔍 | search related to the project | Add or update search |
| 🏷️ | version tag related to the project | Add or update version tag |
| 🚸 | accessibility related to the project | Improve accessibility |
| 👹 | security related to the project | Fix security issues |
| 🤬 | hate code | Hate code |
| 🤯 | mind blown | Mind blown |
| 🤔 | thinking | Thinking |

## Desenvolvimento

```bash
git clone https://github.com/estevam5s/the-best-commited-for-vscode.git
cd the-best-commited-for-vscode
node scripts/verificar.mjs   # confere arquivos, JSON, comandos e chaves esquecidas
npm run empacotar             # gera o .vsix
```

Para testar no editor, abra a pasta no VS Code e aperte `F5`, ou instale o `.vsix` gerado com `code --install-extension the-best-commited-for-vscode-0.0.4.vsix`.

## Publicação e CI

Cada envio para a `main` passa pelo [GitHub Actions](.github/workflows/ci.yml): confere a extensão e gera o pacote.

Uma tag de versão publica:

```bash
npm version patch            # sobe a versão e cria a tag
git push --follow-tags
```

Se a versão do `package.json` ainda não saiu, crie só a tag: `git tag v0.0.4 && git push origin v0.0.4`.

O fluxo envia o `.vsix` e o código para a [Encaixe](https://lojaextensoes.sysresearch.com.br), que publica no Visual Studio Marketplace, e cria a release aqui com o pacote anexado. O repositório não guarda senha: a loja confere a identidade que o próprio GitHub assina em cada execução e só aceita a extensão deste repositório. Antes de criar a tag, escreva a versão nova no [CHANGELOG.md](CHANGELOG.md).

## Problemas e sugestões

Abra uma [issue](https://github.com/estevam5s/the-best-commited-for-vscode/issues) com a versão do VS Code, o que você fez e o que esperava ver. O que mudou em cada versão está no [CHANGELOG.md](CHANGELOG.md).

## Licença

[MIT](LICENSE). Inspirada no Emoji-Log, de Ahmad Awais, e no gitmoji.
