# Como criar um módulo novo no Estudinho

O app (`src/index.html`) é o mesmo para qualquer módulo. Todo o conteúdo de uma prova (eixos, assuntos, cronograma, questões e resumos) fica num objeto de módulo. Há dois jeitos de usar um módulo novo:

| Jeito | Como | Onde aparece |
|---|---|---|
| **Importar (rápido)** | Ajustes → Módulo → **Importar módulo (JSON)** | Só no navegador onde foi importado |
| **Publicar (permanente)** | Salvar `src/modulos/<id>.js` no repositório e acrescentar `<script src="src/modulos/<id>.js"></script>` no `src/index.html`, logo depois do `m8.js` | Em todos os aparelhos, depois do deploy |

Em Ajustes → Módulo, o botão **Baixar modelo** gera um JSON de exemplo já no formato certo. O progresso de cada módulo fica separado.

## Formato

```json
{
  "id": "m9",
  "nome": "Módulo 9",
  "titulo": "Módulo 9: plano e simulados",
  "subtitulo": "Prova na sexta, 16/04, às 14h.",
  "prova": "2027-04-16T14:00:00-03:00",
  "eixos": { "mat": { "n": "Matemática", "w": 0.6 }, "ux": { "n": "User Experience", "w": 0.4 } },
  "topicos": { "mat-exemplo": "Assunto de exemplo de Matemática" },
  "dias": [
    { "d": "2027-04-12", "l": "Seg", "dd": "12/04", "b": [
      ["09:00–10:00", "estudo", "Matemática: assunto", "O que ler ou assistir.", ["mat-exemplo"]],
      ["10:00–10:20", "simulado", "Mini-simulado", "", ["mat-exemplo"]]
    ] }
  ],
  "questoes": [
    { "id": "m9-001", "t": "mat-exemplo", "q": "Enunciado da questão?", "o": [
      ["Alternativa correta.", "ok", "Por que está certa."],
      ["Definição certa de outro conceito parecido.", "viz", "Qual conceito vizinho ela descreve."],
      ["Frase verdadeira, mas incompleta.", "par", "O que falta."],
      ["Ordem ou causa trocada.", "inv", "O que foi invertido."],
      ["Exagero com sempre ou nunca.", "abs", "O contraexemplo."]
    ] }
  ],
  "resumos": {
    "mat-exemplo": {
      "ideia": "A ideia central em uma frase.",
      "conceitos": [["Conceito", "Explicação curta."]],
      "formulas": [["Nome", "fórmula"]],
      "confunda": [["Termo A", "Termo B", "Qual a diferença."]],
      "teste": [["Pergunta rápida?", "Resposta."]]
    }
  }
}
```

| Campo | Obrigatório | Regra |
|---|---|---|
| `id` | sim | Letras minúsculas, números e hífen (ex.: `m9`). Não pode repetir um módulo que já existe. |
| `nome`, `titulo` | sim | `nome` aparece no seletor; `titulo` no topo da página. |
| `prova` | sim | Data e hora no formato ISO, com fuso (`-03:00` para Brasília). |
| `eixos` | sim | Áreas da prova. `w` é o peso no simulado misto; o app normaliza para somar 1. |
| `topicos` | sim | Cada id começa com o id de um eixo e um hífen (`mat-...`). |
| `questoes` | sim | Cada questão tem `t` (um tópico) e alternativas com **exatamente uma** `"ok"`. |
| `dias` | não | Cronograma. Tipos de bloco: `estudo`, `simulado`, `revisao`, `fixo` (compromisso), `comp` (rotina). O último item do bloco lista os tópicos do mini-simulado. |
| `resumos` | não | Um por tópico. Todos os campos internos são opcionais. |
| `discursivas` | não | Perguntas abertas do simulado completo (o app sorteia 2). Cada uma tem `id`, `t` (tópico), `q` (enunciado), `modelo` (resposta de referência) e `criterios` (lista dos pontos que a resposta precisa cobrir). Sem elas, o simulado completo tem 22 objetivas. |
| `cronogramaDe` | não | `"dono"` quando o `dias` do arquivo é o cronograma de uma pessoa só: só a dona do site (código `SYNC_CODE`) o vê na tela. É uma escolha de exibição, não de privacidade: o arquivo do módulo é público, então não coloque nele nada que deva ficar secreto. Os demais usuários recebem um plano gerado de hoje até a prova, com 1 a 5 blocos de estudo por dia à escolha. Omitido, todos veem o `dias` do arquivo. |
| `subtitulo`, `formatoProva`, `notaCronograma`, `notaIntercalado`, `duracaoCompleto` | não | Textos de apoio; `duracaoCompleto` é o limite em minutos do simulado completo. |

**Tipos de armadilha** nas alternativas erradas: `viz` (conceito vizinho), `par` (meia-verdade), `inv` (inversão), `abs` (generalização) e `ctx` (fora de contexto). A explicação de cada alternativa diz por que ela está certa ou errada.

Se o arquivo tiver algum problema, a tela de Ajustes mostra a mensagem com o campo errado e nada é salvo.

## Prompt para gerar um módulo com IA

> Crie um módulo do Estudinho em JSON, seguindo exatamente o formato abaixo (cole o modelo de "Baixar modelo"). Conteúdo: [cole a ementa, os tópicos e o material]. Prova em [data e hora]. Eixos e pesos: [lista].
> Regras: escreva em português; ids de tópico começam com o id do eixo; cada questão tem 5 alternativas com exatamente uma "ok"; as erradas devem ser plausíveis e marcadas com viz, par, inv, abs ou ctx; toda alternativa traz uma explicação curta; inclua um resumo por tópico. Responda só com o JSON, sem comentários.

Revise as questões antes de estudar com elas: a IA pode errar o gabarito.
