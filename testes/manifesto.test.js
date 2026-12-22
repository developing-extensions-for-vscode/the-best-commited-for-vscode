"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const raiz = path.join(__dirname, "..");
const ler = (f) => fs.readFileSync(path.join(raiz, f), "utf8");
const pkg = JSON.parse(ler("package.json"));

test("os dois idiomas têm as mesmas chaves, e todas são usadas", () => {
  const en = JSON.parse(ler("package.nls.json")), pt = JSON.parse(ler("package.nls.pt-br.json"));
  const usadas = [...new Set([...ler("package.json").matchAll(/"%([\w.]+)%"/g)].map((m) => m[1]))].sort();
  assert.deepEqual(Object.keys(en).sort(), usadas);
  assert.deepEqual(Object.keys(pt).sort(), usadas);
});
test("todo menu e atalho aponta para um comando declarado", () => {
  const nomes = new Set(pkg.contributes.commands.map((c) => c.command));
  for (const x of [...Object.values(pkg.contributes.menus).flat(), ...pkg.contributes.keybindings]) if (x.command) assert.ok(nomes.has(x.command), x.command);
});
test("toda configuração é lida pelo código e está no README", () => {
  const codigo = fs.readdirSync(path.join(raiz, "src")).filter((f) => f.endsWith(".js")).map((f) => ler(`src/${f}`)).join("\n");
  const readme = ler("README.md");
  for (const k of Object.keys(pkg.contributes.configuration.properties)) {
    assert.ok(codigo.includes(`cfg("${k.split(".")[1]}"`), k);
    assert.ok(readme.includes(`\`${k}\``), `${k} fora do README`);
  }
});
test("o README lista todos os tipos e só eles", () => {
  const tabela = ler("README.md").split("## Tipos de commit")[1].split("\n## ")[0];
  const linhas = tabela.split("\n").filter((l) => /^\| [^|-]/.test(l)).slice(1).map((l) => l.split("|")[1].trim());
  assert.deepEqual(linhas, require("../src/tipos.json").map((x) => x.emoji));
});
