"use strict";
const vscode = require("vscode");

const cfg = (chave, padrao) => vscode.workspace.getConfiguration("emojiCommits").get(chave, padrao);

/** "pt" ou "en": o que a pessoa escolheu, ou o idioma do VS Code. */
function idioma() {
  const escolhido = cfg("idioma", "automatico");
  if (escolhido === "pt" || escolhido === "en") return escolhido;
  return /^pt/i.test(vscode.env.language) ? "pt" : "en";
}
const t = (pt, en) => (idioma() === "pt" ? pt : en);

module.exports = { cfg, idioma, t };
