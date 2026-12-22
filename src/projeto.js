"use strict";
const vscode = require("vscode");
const { FORMATOS } = require("./nucleo");
const { cfg, t } = require("./textos");
const PADRAO = require("./tipos.json");

const ARQUIVO = ".emoji-commits.json";
const texto = (v) => typeof v === "string" && v.trim() !== "";

/** Tipos vindos de fora podem estar pela metade: completa o que dá e descarta o resto. */
function normalizar(lista) {
  if (!Array.isArray(lista)) return [];
  return lista.filter((x) => x && texto(x.emoji) && texto(x.tipo)).map((x) => {
    const descricao = String(x.descricao ?? x.pt ?? x.tipo);
    return {
      id: String(x.id ?? `${x.tipo}-${x.emoji}`), emoji: x.emoji.trim(), tipo: x.tipo.trim(),
      versao: ["major", "minor", "patch", "none"].includes(x.versao) ? x.versao : "none",
      pt: descricao, en: String(x.en ?? descricao), busca: String(x.busca ?? ""), proprio: true,
    };
  });
}

/** Junta: o arquivo do projeto vale mais que as configurações da pessoa. */
async function lerProjeto(repo) {
  let arquivo = {};
  if (repo) {
    try {
      const bruto = JSON.parse(Buffer.from(await vscode.workspace.fs.readFile(vscode.Uri.joinPath(repo.rootUri, ARQUIVO))).toString("utf8"));
      if (bruto && typeof bruto === "object" && !Array.isArray(bruto)) arquivo = bruto;
    } catch (e) {
      if (e instanceof SyntaxError) vscode.window.showWarningMessage(t(`${ARQUIVO} tem um erro e foi ignorado: ${e.message}`, `${ARQUIVO} is invalid and was ignored: ${e.message}`));
    }
  }
  const proprios = normalizar(arquivo.tipos ?? cfg("tipos", []));
  const soMeus = arquivo.somenteMeusTipos ?? cfg("somenteMeusTipos", false);
  const emojis = new Set(proprios.map((x) => x.emoji));
  const formato = arquivo.formato ?? cfg("formato", "emoji-tipo");
  return {
    tipos: soMeus && proprios.length ? proprios : [...proprios, ...PADRAO.filter((x) => !emojis.has(x.emoji))],
    escopos: (Array.isArray(arquivo.escopos) ? arquivo.escopos : cfg("escopos", [])).filter(texto),
    escopoObrigatorio: Boolean(arquivo.escopoObrigatorio),
    formato: FORMATOS[formato] || (texto(formato) && formato.includes("{assunto}")) ? formato : "emoji-tipo",
    limite: Number(arquivo.limite ?? cfg("limite", 72)) || 72,
    exigirTipo: Boolean(arquivo.exigirTipo ?? cfg("exigirTipo", true)),
  };
}

const MODELO = {
  formato: "emoji-tipo", limite: 72, exigirTipo: true,
  escopos: ["site", "painel", "api"], escopoObrigatorio: false,
  tipos: [{ emoji: "💳", tipo: "feat", descricao: "Cobrança", versao: "minor" }],
  somenteMeusTipos: false,
};

module.exports = { ARQUIVO, MODELO, PADRAO, lerProjeto, normalizar };
