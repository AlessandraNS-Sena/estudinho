/* Identidade visual do Estudinho (v1.2) para o Tailwind 3.4.17 (Play CDN, sem build).
   Este arquivo é carregado logo DEPOIS do script do Tailwind, no <head>, antes de o navegador pintar a página. (Testado: o Play CDN 3.4.17
   substitui window.tailwind ao carregar, então uma configuração feita antes dele é descartada; só vale a feita depois.) Ele é um arquivo à parte,
   e não um <script> inline, porque a política de segurança do site (vercel.json) não permite script inline.

   PALETA OFICIAL: as seis cores abaixo são a única fonte de verdade. Elas não são trocadas por tons pastéis.
   TONS DERIVADOS (documentados, só para contraste e profundidade; nunca substituem as seis): ink, blue-dark, pink-deep, sand-light,
   sand-dark, lime-deep, gold (estrela dourada do mascote). Cada um existe por um motivo de acessibilidade, descrito ao lado.
   Cores "semânticas" (fundo, cartao, texto…) apontam para variáveis CSS (css/styles.css) e trocam sozinhas entre claro e escuro. */
tailwind.config = {
  /* segue o botão de tema (data-theme="dark"); sem escolha, o css/styles.css segue o sistema */
  darkMode: ["selector", '[data-theme="dark"]'],
  /* o app já tem seu próprio reset; ligar o preflight mudaria botões, títulos e SVGs */
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        estudinho: {
          /* as seis cores oficiais */
          blue: "#203F9A",         /* azul profundo: navegação, títulos, ação primária, contornos */
          pink: "#EB4797",         /* rosa: CTA secundário, destaques (texto sobre ele: ink, nunca branco) */
          "pink-light": "#F7ACC6", /* rosa claro: fundos suaves, detalhes dos mascotes */
          sky: "#94C2DA",          /* azul céu: ilustrações, estados de foco */
          lime: "#C4E87D",         /* verde-limão: só acertos, conquistas, progresso concluído (nunca cor de texto) */
          sand: "#EFE8E0",         /* areia: fundo principal */
          /* derivados documentados */
          ink: "#0F1B45",          /* azul-noite: texto sobre rosa (4,7:1) e fundo do tema escuro */
          "blue-dark": "#1A2B66",  /* superfície do tema escuro */
          "pink-deep": "#AD1259",  /* rosa escuro: texto/contorno de foco em rosa sobre areia (5,7:1) */
          "sand-light": "#FAF7F2", /* branco quente dos cartões */
          "sand-dark": "#CFC4B6",  /* linhas e divisórias */
          "lime-deep": "#2F5D12",  /* texto/ícone de acerto sobre verde-limão (5,6:1) */
          gold: "#F2C14E"          /* estrela dourada do mascote (só ilustração) */
        },
        /* semânticas (mudam com o tema) */
        fundo: "var(--bg)",
        cartao: "var(--card)",
        texto: "var(--ink)",
        suave: "var(--mut)",
        linha: "var(--line)",
        areia: "var(--sand)",
        contorno: "var(--outline)",
        rosa: "var(--dpink)",
        azul: "var(--dblue)",
        violeta: "var(--dviolet)",
        verde: "var(--dgreen)",
        okbg: "var(--okbg)",
        badbg: "var(--badbg)",
        whybg: "var(--whybg)"
      },
      fontFamily: {
        heading: ["Fredoka", "Trebuchet MS", "Arial Rounded MT Bold", "sans-serif"],
        body: ["Nunito Sans", "Arial", "system-ui", "sans-serif"]
      },
      borderRadius: { nuvem: "24px", bolha: "18px" },
      boxShadow: {
        soft: "var(--shadow)",
        btn: "0 3px 8px var(--ld24)",
        aba: "0 3px 10px var(--ld23)",
        pilula: "0 6px 18px var(--ld38)",
        painel: "0 14px 40px var(--ld39)"
      },
      /* animações curtas (150 a 250 ms nas interações); o css/styles.css as desliga com prefers-reduced-motion */
      transitionDuration: { 150: "150ms", 200: "200ms", 250: "250ms" },
      keyframes: {
        pop: { from: { transform: "translateY(8px) scale(.99)", opacity: ".5" }, to: { transform: "none", opacity: "1" } }
      }
    }
  }
};
