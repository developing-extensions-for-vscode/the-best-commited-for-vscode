"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync, spawnSync } = require("node:child_process");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const N = require("../src/nucleo");
const tipos = require("../src/tipos.json");
const T = (id) => tipos.find((x) => x.id === id);
const c = (assunto, corpo = "") => ({ curto: "abc1234", assunto, corpo });

test("os tipos têm todos os campos e nada repetido", () => {
  for (const x of tipos) for (const k of ["id", "emoji", "tipo", "versao", "pt", "en"]) assert.ok(x[k], `${x.id}.${k}`);
  assert.equal(new Set(tipos.map((x) => x.emoji)).size, tipos.length);
  for (const x of tipos) assert.ok(N.TIPOS_CONVENCIONAIS.includes(x.tipo), x.tipo);
});

test("monta a mensagem inteira", () => {
  assert.equal(N.montar({ tipo: T("novidade"), escopo: "login", assunto: "entrar com Google", corpo: "Pedido dos clientes.", quebra: "a rota /auth mudou", referencia: "Closes #12", coautores: ["Ana <a@b.c>"] }),
    "✨ feat(login)!: entrar com Google\n\nPedido dos clientes.\n\nBREAKING CHANGE: a rota /auth mudou\nCloses #12\nCo-authored-by: Ana <a@b.c>");
});

test("todo tipo, em todo formato, volta a ser lido igual", () => {
  for (const f of ["emoji-tipo", "tipo-emoji", "tipo", "emoji"]) for (const x of tipos) {
    const a = N.analisar(N.cabecalho({ tipo: x, escopo: "api", assunto: "muda isto" }, f), tipos);
    assert.equal(a.tipo, x.tipo, `${f} ${x.id}`);
    assert.equal(a.assunto, "muda isto", `${f} ${x.id}`);
    if (f !== "emoji") assert.equal(a.escopo, "api");
    if (f !== "tipo") assert.equal(a.porEmoji.id, x.id);
  }
});

test("dois pontos no texto comum não viram tipo", () => {
  const a = N.analisar("Nota: rever isto", tipos);
  assert.equal(a.tipo, null);
  assert.equal(a.assunto, "Nota: rever isto");
});

test("trocar o tipo não empilha emojis e guarda o resto", () => {
  const um = N.trocarTipo("arruma o menu\n\ndetalhe", T("correcao"), tipos, "emoji-tipo");
  assert.equal(um, "🐛 fix: arruma o menu\n\ndetalhe");
  assert.equal(N.trocarTipo(um, T("novidade"), tipos, "emoji-tipo"), "✨ feat: arruma o menu\n\ndetalhe");
  assert.equal(N.trocarTipo("", T("novidade"), tipos, "emoji"), "✨ ");
});

test("sugere pelo que mudou", () => {
  const s = (...a) => N.sugerir(a.map(([caminho, estado = "mudado"]) => ({ caminho, estado })), tipos)[0]?.id;
  assert.equal(s(["README.md"]), "documentacao");
  assert.equal(s([".github/workflows/ci.yml"]), "ci");
  assert.equal(s(["package-lock.json"]), "dep-sobe");
  assert.equal(s(["src/a.test.ts"]), "testes");
  assert.equal(s(["src/novo.ts", "novo"], ["src/novo.test.ts", "novo"], ["README.md"]), "novidade");
  assert.equal(s(["src/velho.ts", "apagado"]), "remocao");
  assert.equal(s(), undefined);
});

test("escopos ignoram pastas neutras", () => {
  assert.deepEqual(N.escoposPossiveis([{ caminho: "src/login/a.ts" }, { caminho: "src/login/b.ts" }, { caminho: "src/app/(site)/menu/c.ts" }, { caminho: "a.md" }], ["login", "api"]), ["login", "menu", "api"]);
});

test("referência pelo nome do ramo", () => {
  for (const [r, e] of [["feature/ABC-123-login", "ABC-123"], ["fix/42-menu", "#42"], ["issue-7", "#7"], ["main", ""], ["release/2.0", ""], ["v18-migracao", ""], [undefined, ""]]) assert.equal(N.referenciaDoRamo(r), e, String(r));
});

test("valida a mensagem", () => {
  const v = (m, o) => N.validar(m, tipos, o).map((p) => p.codigo);
  assert.deepEqual(v("✨ feat: entra com Google"), []);
  assert.deepEqual(v("mudei"), ["sem-tipo"]);
  assert.deepEqual(v("mudei", { exigirTipo: false }), []);
  assert.deepEqual(v("fix: "), ["sem-assunto"]);
  assert.deepEqual(v("fix: menu."), ["ponto"]);
  assert.deepEqual(v("fix: espera..."), []);
  assert.deepEqual(v(`fix: ${"a".repeat(80)}`), ["longo"]);
  assert.deepEqual(v("fix: menu\ncolado"), ["sem-linha-vazia"]);
  assert.deepEqual(v("Merge branch 'x'"), []);
  assert.deepEqual(v("\n# comentário do git\n"), []);
  assert.deepEqual(v("fix: a\n# comentário\n"), []);
});

test("changelog agrupa, liga e separa o que quebra", () => {
  const s = N.changelog([c("✨ feat(api): busca"), c("fix!: porta nova", "BREAKING CHANGE: use a 8080"), c("Merge x"), c("algo solto")], tipos, { titulo: "2.0.0", linkDoCommit: (h) => `https://x/${h}` });
  assert.match(s, /^## 2\.0\.0\n\n### O que quebra\n\n- use a 8080/);
  assert.match(s, /### Novidades\n\n- \*\*api\*\*: busca \(\[`abc1234`\]\(https:\/\/x\/abc1234\)\)/);
  assert.match(s, /### Outros\n\n- algo solto/);
  assert.doesNotMatch(s, /Merge/);
});

test("próxima versão", () => {
  const p = (v, ...m) => N.proximaVersao(v, m.map((x) => c(x)), tipos);
  assert.equal(p("v1.2.3", "fix: a"), "v1.2.4");
  assert.equal(p("1.2.3", "fix: a", "feat: b"), "1.3.0");
  assert.equal(p("1.2.3", "feat!: b"), "2.0.0");
  assert.equal(p("0.2.3", "feat!: b"), "0.3.0");
  assert.equal(p("1.2.3", "🌐 feat: traduz"), "1.2.4");
  assert.equal(p("1.2.3", "docs: a"), null);
  assert.equal(p("", "feat: a"), "v0.1.0");
});

test("quebra linhas sem cortar palavra", () => {
  assert.ok(N.dobrar("palavra ".repeat(40).trim()).split("\n").every((l) => l.length <= 72));
  assert.equal(N.dobrar("a\n\nb"), "a\n\nb");
});

test("o gancho aceita e recusa num Git de verdade", { skip: process.platform === "win32" }, () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "emoji-"));
  try {
    const git = (...a) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: d, encoding: "utf8" });
    execFileSync("git", ["init", "-q"], { cwd: d });
    fs.writeFileSync(path.join(d, ".git/hooks/commit-msg"), N.gancho(tipos, "sem tipo"), { mode: 0o755 });
    const ok = (m) => git("commit", "--allow-empty", "-q", "-m", m).status === 0;
    for (const x of tipos) assert.ok(ok(N.cabecalho({ tipo: x, escopo: "a b", assunto: "ação" }, "emoji-tipo")), x.id);
    for (const m of ["feat: a", "fix(api)!: b", "chore: 🔧 c", "🐛 conserta", "Merge branch 'x'"]) assert.ok(ok(m), m);
    for (const m of ["mudei", "Nota: x", "feat:", "🐛"]) assert.ok(!ok(m), m);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});
