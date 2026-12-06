/* O Estudinho oficial: sempre a ILUSTRAÇÃO aprovada (assets/mascotes/*.webp), nunca um desenho refeito em SVG ou CSS.
   Este arquivo só escolhe qual pose mostrar em cada lugar e monta a <img>. Poses e contextos:
   boas-vindas (Hoje, saudação) · acenando · lendo / lendo-2 (Resumos, estudo) · estudando-mesa (foco) · anotando (simulados)
   pensativo (erros, estados vazios) · joinha (dicas) · cafe (pausa) · dormindo-nuvem / dormindo-lua / dormindo-cobertor (descanso, Ajustes)
   comemorando / festa / trofeu (conclusão e conquistas) · livro-rosa (cronograma) · estudinho (arte original, identidade)
   Para trocar a pose de um lugar, mude só o nome aqui ou na chamada. Para uma pose nova, peça a arte oficial: não desenhe. */
(function (root) {
"use strict";
const POSES = ["estudinho", "acenando", "lendo", "lendo-2", "comemorando", "festa", "trofeu", "dormindo-nuvem", "dormindo-lua", "dormindo-cobertor",
  "estudando-mesa", "livro-rosa", "pensativo", "anotando", "cafe", "joinha", "boas-vindas", "rosto"];
/* nome em português simples para o leitor de tela (as imagens são decorativas, alt="" por padrão) */
const ROTULOS = { estudinho: "Estudinho sentado numa nuvem com livros e lápis", acenando: "Estudinho acenando", lendo: "Estudinho lendo", "lendo-2": "Estudinho lendo",
  comemorando: "Estudinho comemorando", festa: "Estudinho em festa", trofeu: "Estudinho com um troféu", "dormindo-nuvem": "Estudinho descansando na nuvem",
  "dormindo-lua": "Estudinho dormindo sob a lua", "dormindo-cobertor": "Estudinho dormindo com um cobertor", "estudando-mesa": "Estudinho escrevendo na mesa",
  "livro-rosa": "Estudinho com um livro rosa", pensativo: "Estudinho pensativo", anotando: "Estudinho anotando", cafe: "Estudinho com um chocolate quente",
  joinha: "Estudinho fazendo joinha", "boas-vindas": "Estudinho de braços abertos", rosto: "Estudinho" };
function src(pose, t) { return `assets/mascotes/${pose}-${t}.webp`; }
function img(pose, o) {
  o = o || {}; if (!POSES.includes(pose)) pose = "boas-vindas";
  const alt = o.label === true ? ROTULOS[pose] : (o.label || "");
  const small = pose === "rosto" ? 160 : 320, big = pose === "rosto" ? 320 : 640;
  return `<img class="estudinho-img ${o.cls || ""}" src="${src(pose, small)}" srcset="${src(pose, small)} 1x, ${src(pose, big)} 2x" alt="${alt}"${alt ? "" : ' aria-hidden="true"'} decoding="async"${o.eager ? "" : ' loading="lazy"'}${o.w ? ` width="${o.w}"` : ""}>`;
}
const api = { POSES, ROTULOS, img, src };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Estudinho = api;
})(typeof window !== "undefined" ? window : globalThis);
