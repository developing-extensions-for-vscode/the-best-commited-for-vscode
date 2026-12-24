<p align="center">
  <img src="Logo.png" alt="Logo Emoji Commits" width="128">
</p>

<h1 align="center">Emoji Commits</h1>

<p align="center">Mensagens de commit claras e no padrão: a extensão olha o que mudou, sugere o tipo e confere o texto enquanto você escreve.</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=EstevamSouza.the-best-commited-for-vscode"><img alt="Visual Studio Marketplace" src="https://img.shields.io/badge/Marketplace-1.0.0-0078D4"></a>
  <a href="https://github.com/estevam5s/the-best-commited-for-vscode/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/estevam5s/the-best-commited-for-vscode/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="VS Code" src="https://img.shields.io/badge/VS%20Code-1.75.0%2B-2C2C32">
  <img alt="Licença MIT" src="https://img.shields.io/badge/licen%C3%A7a-MIT-2C2C32">
</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=EstevamSouza.the-best-commited-for-vscode">Marketplace</a> ·
  <a href="https://lojaextensoes.sysresearch.com.br/itens/EstevamSouza.the-best-commited-for-vscode">Encaixe</a> ·
  <a href="CHANGELOG.md">Mudanças</a> ·
  <a href="https://github.com/estevam5s/the-best-commited-for-vscode/issues">Problemas</a>
</p>

```text
✨ feat(login): entrar com Google

Pedido dos clientes que não querem mais uma senha.

BREAKING CHANGE: a rota /auth agora é /entrar
Closes #12
```

## Índice

- [Em números](#em-números)
- [Instalação](#instalação)
- [Como usar](#como-usar)
- [O que ela faz](#o-que-ela-faz)
- [Comandos](#comandos)
- [Regras do projeto](#regras-do-projeto)
- [Configurações](#configurações)
- [Tipos de commit](#tipos-de-commit)
- [Privacidade](#privacidade)
- [Como funciona](#como-funciona)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Problemas comuns](#problemas-comuns)
- [Perguntas frequentes](#perguntas-frequentes)
- [Desenvolvimento](#desenvolvimento)
- [Publicação e CI](#publicação-e-ci)
- [Outras extensões do autor](#outras-extensões-do-autor)
- [Problemas e sugestões](#problemas-e-sugestões)
- [Licença](#licença)

## Em números

| | |
|---|---|
| Comandos | 12 |
| Configurações | 12 |
| Bibliotecas de terceiros | nenhuma |
| Roda código no editor | sim |
| VS Code mínimo | 1.75.0 |
| Versão | 1.0.0 |

## Instalação

No VS Code, abra o painel de extensões (`Ctrl+Shift+X`), procure por **Emoji Commits** e clique em **Instalar**. Pelo terminal:

```bash
code --install-extension EstevamSouza.the-best-commited-for-vscode
```

Precisa do VS Code 1.75 ou mais novo e do Git.

## Como usar

1. Abra o painel do Git (`Ctrl+Shift+G`).
2. Clique no emoji, no alto do painel, para escolher só o tipo. Ou na varinha, para montar a mensagem inteira (`Ctrl+Alt+G`, no Mac `Cmd+Alt+G`).
3. Confira e faça o commit.

Também dá para escrever direto na caixa: digite `:` ou o começo de um tipo e escolha na lista (`Ctrl+Espaço`).

## O que ela faz

- **Sugere pelo que mudou.** Só documentação? O primeiro da lista é 📝. Só o `package-lock.json`? É ⬆️.
- **Oferece o escopo** a partir das pastas mudadas e dos escopos já usados no histórico.
- **Lê a tarefa do nome do ramo.** `feature/ABC-12` vira `Refs ABC-12`; `fix/42-menu` vira `Refs #42`.
- **Confere enquanto você escreve**: tipo faltando, linha longa, ponto no fim, falta de linha vazia. Com correção rápida.
- **Gera o changelog e a próxima versão** a partir dos commits.
- **Funciona em português e em inglês**, seguindo o idioma do VS Code.
- **Várias pastas no mesmo editor**: usa o repositório em que você clicou.

## Comandos

Na paleta (`Ctrl+Shift+P`), digite **Emoji Commits**. Eles também ficam no menu `...` do painel do Git.

| Comando | O que faz |
|---|---|
| Escolher o tipo e o emoji | Põe `✨ feat:` no começo da mensagem. Trocar de ideia troca o emoji, não empilha |
| Montar a mensagem passo a passo | Tipo, escopo, resumo, detalhes, quebra e tarefa, com botão de voltar |
| Conferir a mensagem e fazer o commit | Mostra o que falta e faz o commit dos arquivos preparados |
| Usar a mensagem de outro commit | Lista os 100 últimos commits |
| Corrigir a mensagem do último commit | Só se ele ainda não foi enviado. Não mexe nos arquivos preparados |
| Acrescentar coautores | Escolhe entre quem já fez commit no projeto |
| Gerar o changelog | Agrupa os commits desde a última tag no `CHANGELOG.md`, sem salvar |
| Próxima versão | Calcula pelo que mudou e cria a tag se você confirmar |
| Relatório dos commits | Quantos commits por tipo, escopo e pessoa, e quais mensagens melhorar |
| Conferir também no terminal (gancho do Git) | Liga e desliga um gancho `commit-msg` que recusa mensagem sem tipo |
| Regras deste projeto | Cria o `.emoji-commits.json` |
| Inserir emoji no arquivo | Insere o emoji onde está o cursor |

## Regras do projeto

Para a equipe toda seguir o mesmo combinado, crie o `.emoji-commits.json` na raiz do repositório. Ele vale mais que as configurações de cada pessoa.

```json
{
  "formato": "emoji-tipo",
  "limite": 72,
  "escopos": ["site", "painel", "api"],
  "escopoObrigatorio": true,
  "tipos": [
    { "emoji": "💳", "tipo": "feat", "descricao": "Cobrança", "versao": "minor" }
  ]
}
```

| Formato | Resultado |
|---|---|
| `emoji-tipo` | `✨ feat(login): entrar com Google` |
| `tipo-emoji` | `feat(login): ✨ entrar com Google` |
| `tipo` | `feat(login): entrar com Google` |
| `emoji` | `✨ entrar com Google` |

Ferramentas como commitlint e semantic-release esperam `tipo-emoji` ou `tipo`.

## Configurações

| Opção | Padrão | Para quê |
|---|---|---|
| `emojiCommits.formato` | `"emoji-tipo"` | Como a primeira linha é escrita. Aceita também um modelo próprio com {emoji}, {tipo}, {escopo}, {quebra} e {assunto}. |
| `emojiCommits.idioma` | `"automatico"` | Idioma dos textos da extensão. |
| `emojiCommits.limite` | `72` | Limite de letras da primeira linha. |
| `emojiCommits.avisos` | `true` | Avisar sobre problemas enquanto você escreve a mensagem. |
| `emojiCommits.exigirTipo` | `true` | Avisar quando falta o tipo da mudança. |
| `emojiCommits.escopos` | `[]` | Escopos oferecidos. Vazio usa as pastas mudadas e o histórico. |
| `emojiCommits.perguntarCorpo` | `true` | No passo a passo, perguntar os detalhes. |
| `emojiCommits.perguntarQuebra` | `true` | No passo a passo, perguntar se quebra compatibilidade. |
| `emojiCommits.perguntarReferencia` | `true` | No passo a passo, perguntar a tarefa ligada. |
| `emojiCommits.referenciaDoRamo` | `true` | Tirar o número da tarefa do nome do ramo (feature/ABC-12, fix/42-login). |
| `emojiCommits.tipos` | `[]` | Tipos próprios: emoji, tipo, descricao e versao (major, minor, patch ou none). |
| `emojiCommits.somenteMeusTipos` | `false` | Mostrar só os tipos próprios. |

## Tipos de commit

São 62. A última coluna diz que número da versão cada um sobe.

| Emoji | Tipo | Quando usar | Versão |
|---|---|---|---|
| ✨ | `feat` | Novidade para quem usa | do meio |
| 🐛 | `fix` | Correção de defeito | menor |
| 🚑️ | `fix` | Correção urgente em produção | menor |
| 🔒️ | `fix` | Correção de segurança | menor |
| 🩹 | `fix` | Ajuste pequeno, sem gravidade | menor |
| 📝 | `docs` | Documentação | não muda |
| 💡 | `docs` | Comentários no código | não muda |
| 🎨 | `style` | Formatação e organização do código | não muda |
| 💄 | `style` | Visual da interface | menor |
| ♻️ | `refactor` | Refatoração, sem mudar o que faz | não muda |
| ⚡️ | `perf` | Mais rápido ou mais leve | menor |
| ✅ | `test` | Testes novos ou corrigidos | não muda |
| 🧪 | `test` | Teste que ainda falha | não muda |
| 📸 | `test` | Snapshots de teste | não muda |
| 📦️ | `build` | Empacotamento e construção | não muda |
| ➕ | `build` | Dependência nova | menor |
| ➖ | `build` | Dependência removida | menor |
| ⬆️ | `build` | Dependências atualizadas | menor |
| ⬇️ | `build` | Dependência em versão anterior | menor |
| 📌 | `build` | Dependência fixada numa versão | menor |
| 👷 | `ci` | Integração contínua | não muda |
| 💚 | `ci` | Conserto da integração contínua | não muda |
| 🐳 | `build` | Docker e contêineres | não muda |
| 🧱 | `chore` | Infraestrutura | não muda |
| 🚀 | `chore` | Publicação em produção | não muda |
| 🔖 | `chore` | Versão ou etiqueta | não muda |
| 🔧 | `chore` | Arquivos de configuração | não muda |
| 🔨 | `chore` | Scripts de desenvolvimento | não muda |
| 🔥 | `refactor` | Código ou arquivo removido | não muda |
| ⚰️ | `refactor` | Código sem uso removido | não muda |
| 🚚 | `refactor` | Arquivo movido ou renomeado | não muda |
| ⏪️ | `revert` | Desfaz uma mudança | menor |
| 🔀 | `chore` | Junção de ramos | não muda |
| 🎉 | `chore` | Começo do projeto | não muda |
| 🚧 | `chore` | Trabalho em andamento | não muda |
| 🌐 | `feat` | Tradução e idiomas | menor |
| ✏️ | `fix` | Erro de digitação | menor |
| 💬 | `feat` | Textos da tela | menor |
| ♿️ | `feat` | Acessibilidade | menor |
| 🚸 | `feat` | Facilidade de uso | menor |
| 📱 | `feat` | Telas de celular | menor |
| 💫 | `feat` | Animações e transições | menor |
| 🍱 | `chore` | Imagens, sons e outros arquivos | menor |
| 🗃️ | `feat` | Banco de dados | menor |
| 🏷️ | `refactor` | Tipos | não muda |
| 👔 | `feat` | Regra de negócio | menor |
| 🦺 | `feat` | Validação | menor |
| 🥅 | `fix` | Tratamento de erros | menor |
| 🛂 | `feat` | Login, papéis e permissões | menor |
| 👽️ | `fix` | Mudança numa API de fora | menor |
| 🧊 | `perf` | Cache | menor |
| 🔍️ | `feat` | Busca e SEO | menor |
| 📈 | `feat` | Métricas e análises | menor |
| 🔊 | `chore` | Registros adicionados | não muda |
| 🔇 | `chore` | Registros removidos | não muda |
| 🏗️ | `refactor` | Mudança de arquitetura | não muda |
| ⚗️ | `chore` | Experimento | não muda |
| 🙈 | `chore` | Arquivo .gitignore | não muda |
| 📄 | `docs` | Licença | não muda |
| 👥 | `docs` | Pessoas que contribuíram | não muda |
| 🚩 | `feat` | Chave de recurso | menor |
| 🗑️ | `refactor` | Marcado como obsoleto | não muda |

## Privacidade

Nada sai do seu computador. A extensão só conversa com o Git que o VS Code já usa, não envia dados e não tem dependências.

## Como funciona

A extensão só liga quando é usada, e conversa com o editor pela API do VS Code.

```mermaid
flowchart LR
  A[Comando, atalho ou menu] --> B[src/extension.js]
  B --> C[API do VS Code]
  C --> D[Editor, avisos e painéis]
```

## Estrutura do repositório

```text
the-best-commited-for-vscode/
├── .github/               integração e publicação (1 arquivo)
├── images/                imagens (4 arquivos)
├── scripts/               conferência antes de publicar (1 arquivo)
├── src/                   código da extensão (9 arquivos)
├── testes/                testes automáticos (2 arquivos)
├── CHANGELOG.md           o que mudou em cada versão
├── LICENSE                licença MIT
└── package.json           manifesto: nome, versão e o que a extensão oferece
```

## Problemas comuns

| O que acontece | O que fazer |
|---|---|
| O comando não aparece na paleta | Confira se o VS Code é 1.75.0 ou mais novo e recarregue a janela (**Developer: Reload Window**). |
| O comando dá erro | Abra **Ajuda, Alternar Ferramentas do Desenvolvedor**, aba Console, copie a mensagem e mande numa issue. |

## Perguntas frequentes

**Funciona no Cursor, Windsurf ou VSCodium?**

Esses editores usam outra loja. Baixe o `.vsix` nas [releases](https://github.com/estevam5s/the-best-commited-for-vscode/releases) e use **Instalar do VSIX**. Não é testada neles.

**Como atualizo?**

O VS Code atualiza sozinho. Para forçar, abra a extensão no painel e clique em **Atualizar**.

**Como removo?**

`code --uninstall-extension EstevamSouza.the-best-commited-for-vscode`

## Desenvolvimento

```bash
git clone https://github.com/estevam5s/the-best-commited-for-vscode.git
cd the-best-commited-for-vscode
npm run testar                # testes das regras e do manifesto
node scripts/verificar.mjs   # confere arquivos, JSON, comandos e chaves esquecidas
npm run empacotar             # gera o .vsix
```

Para testar no editor, abra a pasta no VS Code e aperte `F5`, ou instale o `.vsix` gerado com `code --install-extension the-best-commited-for-vscode-1.0.0.vsix`.

## Publicação e CI

Cada envio para a `main` passa pelo [GitHub Actions](.github/workflows/ci.yml): roda os testes, confere a extensão e gera o pacote.

Uma tag de versão publica:

```bash
npm version patch            # sobe a versão e cria a tag
git push --follow-tags
```

Se a versão do `package.json` ainda não saiu, crie só a tag: `git tag v1.0.0 && git push origin v1.0.0`.

O fluxo envia o `.vsix` e o código para a [Encaixe](https://lojaextensoes.sysresearch.com.br), que publica no Visual Studio Marketplace, e cria a release aqui com o pacote anexado. O repositório não guarda senha: a loja confere a identidade que o próprio GitHub assina em cada execução e só aceita a extensão deste repositório. Antes de criar a tag, escreva a versão nova no [CHANGELOG.md](CHANGELOG.md).

## Outras extensões do autor

| Grupo | Extensões |
|---|---|
| Atalhos de código | [NestJS Snippets](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.nestjs-snippets-for-vscode) · [Fastify Snippets](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.fastify-snippets-for-vscode) · [Apollo Snippets](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.apollo-snippets) · [Ultimate Snippets](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.js-ultimate-snippets) · [CodeCraft C/C++ Snippets](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.codecraftcplusplussnippets) · [C and C++ Snippets](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.csnippetsforvscode) · [Emoji Programming Languages Badges](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.emoji-programming-languages-badges) |
| Temas e ícones | [The Best Themes for Programmers](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.the-best-themes-for-programmers) · [NestJS Full Color Theme](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.nestjs-codes-vscode-theme) · [Slick Icon Theme](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.slick-icon-theme) · [PyTrack Themes](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.pytrack-themes) |
| Python | [Python Project API](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.generate-python-project) · [Python Project Creator API Master](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.pp-ai-api) · [PyTrack para VS Code](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.pytrack) · [PyTrack Autocomplete](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.pytrack-autocomplete) |
| Pacotes | [Nest Essentials](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.nest-essentials) · [Pack Essentials](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.pack-extension-essentials) · [Node.js Full Pack](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.nodejs-full-pack) |
| Ferramentas | [Algorithm Complexity Analyzer Pro](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.algorithm-complexity-analyzer-pro) · [TypeScript Docstrings](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.snippets-ts-docstrings) · [JavaScript Docstrings](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.snippets-js-docstrings) · [Barreira ._](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.barreira-appledouble) · [DataForge para VS Code](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.dataforge-language) |

## Problemas e sugestões

Abra uma [issue](https://github.com/estevam5s/the-best-commited-for-vscode/issues) com a versão do VS Code, o que você fez e o que esperava ver. O que mudou em cada versão está no [CHANGELOG.md](CHANGELOG.md).

## Licença

[MIT](LICENSE). Inspirada no Emoji-Log, de Ahmad Awais, e no gitmoji.
