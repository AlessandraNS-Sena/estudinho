/* Tema do Estudinho para o Tailwind (Play CDN). Carregado depois do script do CDN, em todas as páginas.
   Tema: Ursinhos Carinhosos dos anos 80: pastéis, nuvens, arco-íris, estrelas e corações.
   Cores fixas = paleta pastel. Cores "semânticas" = variáveis CSS (styles.css), que trocam sozinhas entre claro e escuro. */
tailwind.config = {
  /* "manual" = segue o botão de tema (data-theme="dark"); sem escolha, segue o sistema (styles.css cuida disso) */
  darkMode: ["selector", '[data-theme="dark"]'],
  /* O app já tem seu próprio reset; ligar o preflight mudaria botões, títulos e SVGs. */
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        /* paleta pastel anos 80 */
        creme: "#FFFDF7",
        ceu: "#F0F8FF",
        chiclete: "#FF9CEE", /* rosa chiclete */
        nuvem: "#85D7FF",    /* azul nuvem */
        sol: "#FFE66D",      /* amarelo sol */
        lilas: "#C5A3FF",    /* lilás mágico */
        menta: "#9BF6FF",    /* verde menta (aqua) */
        tinta: "#2D234A",    /* texto: roxo escuro, nunca preto puro */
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
        titulo: ["Fredoka", "Nunito", "sans-serif"],
        corpo: ["Nunito", "Quicksand", "system-ui", "sans-serif"]
      },
      borderRadius: { nuvem: "24px", bolha: "18px" },
      boxShadow: {
        soft: "var(--shadow)",                 /* sombra de nuvem, colorida */
        btn: "0 3px 8px var(--ld24)",
        aba: "0 3px 10px var(--ld23)",
        pilula: "0 6px 18px var(--ld38)",
        painel: "0 14px 40px var(--ld39)"
      },
      keyframes: {
        pop: { from: { transform: "translateY(8px) scale(.99)", opacity: ".5" }, to: { transform: "none", opacity: "1" } }
      }
    }
  }
};
