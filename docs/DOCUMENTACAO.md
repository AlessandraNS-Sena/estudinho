# ESTUDINHO (SIMULADOS MÓDULO 8)

**Documentação técnica da aplicação**

Alessandra Nascimento Santos Sena

Brasil
2026

Versão 1.1 · Site: https://estudinho.vercel.app · Repositório: https://github.com/AlessandraNS-Sena/estudinho

> **Nota de formatação.** Este documento segue a estrutura e as convenções da ABNT: numeração progressiva das seções (NBR 6024), resumo (NBR 6028), citações (NBR 10520), referências (NBR 6023) e figuras com título e fonte (NBR 14724). Os diagramas são escritos em [Mermaid](https://mermaid.js.org/), que o GitHub desenha direto na página; para ler o código de um diagrama, use o botão "Raw".

## RESUMO

O Estudinho é uma plataforma web de estudo para uma prova de múltipla escolha com cinco eixos de conteúdo. Reúne cronograma, simulados com correção por tipo de armadilha, revisão espaçada de erros, resumos para recuperação ativa, pomodoro e sincronização do progresso entre aparelhos, com cadastro por código pessoal. Este documento descreve os elementos do site, as regras de negócio, a arquitetura, os modelos de dados, a fundamentação nas pesquisas sobre aprendizagem, a API, a segurança, a privacidade, a acessibilidade e a validação da aplicação.

**Palavras-chave:** estudo; simulados; revisão espaçada; recuperação ativa; aplicação web.

## SUMÁRIO

1. [VISÃO GERAL](#1-visão-geral)
2. [ELEMENTOS DO SITE](#2-elementos-do-site)
3. [REGRAS DE NEGÓCIO](#3-regras-de-negócio)
4. [ARQUITETURA](#4-arquitetura)
5. [DIAGRAMA DE CLASSES](#5-diagrama-de-classes)
6. [DIAGRAMAS DE ATIVIDADE](#6-diagramas-de-atividade)
7. [DIAGRAMA DE ENTIDADE E RELACIONAMENTO](#7-diagrama-de-entidade-e-relacionamento)
8. [FUNDAMENTAÇÃO DAS METODOLOGIAS DE ESTUDO](#8-fundamentação-das-metodologias-de-estudo)
9. [REFERÊNCIA DA API](#9-referência-da-api)
10. [SEGURANÇA, PRIVACIDADE E ACESSIBILIDADE](#10-segurança-privacidade-e-acessibilidade)
11. [QUALIDADE E VALIDAÇÃO](#11-qualidade-e-validação)
12. [LIMITAÇÕES E EVOLUÇÃO](#12-limitações-e-evolução)
13. [REFERÊNCIAS](#13-referências)

---

## LISTA DE FIGURAS

Figura 1 – Arquitetura geral do sistema  
Figura 2 – Diagrama de classes do conteúdo do módulo  
Figura 3 – Diagrama de classes do progresso e das sessões de estudo  
Figura 4 – Diagrama de classes do armazenamento e da sincronização  
Figura 5 – Diagrama de atividade de uma sessão de simulado  
Figura 6 – Diagrama de atividade da abertura da página e da sincronização do progresso  
Figura 7 – Diagrama de atividade do pomodoro  
Figura 8 – Diagrama de entidade e relacionamento  

## LISTA DE QUADROS

Quadro 1 – Sintomas observados e suas consequências  
Quadro 2 – Elementos presentes em todas as telas  
Quadro 3 – Formatos de simulado  
Quadro 4 – Ajustes disponíveis  
Quadro 5 – Termos da prioridade de uma questão  
Quadro 6 – Tipos de alternativa  
Quadro 7 – Campos de armazenamento e sincronização  
Quadro 8 – Coleções do Redis e entidades correspondentes  
Quadro 9 – Elementos do site, princípios de estudo e referências principais  
Quadro 10 – Pontos de acesso da API  
Quadro 11 – Regras dos campos da API  
Quadro 12 – Códigos de erro da API  
Quadro 13 – Verificações de qualidade e resultados  
Quadro 14 – Limitações e evolução possível  

---

## 1. VISÃO GERAL

**Estudinho** (antes, Simulados Módulo 8) é uma plataforma web de estudo para uma prova de múltipla escolha com cinco eixos de conteúdo: Matemática, User Experience, Computação, Negócios e Liderança. Nessa prova, as alternativas erradas são escritas para parecerem quase certas. O erro, portanto, quase nunca é aleatório: tem um padrão, e o padrão pode ser treinado.

### 1.1 Problema

<p align="center"><b>Quadro 1 – Sintomas observados e suas consequências</b></p>

<table align="center">
<thead><tr><th>Sintoma observado</th><th>Consequência</th></tr></thead>
<tbody>
<tr><td>Reler o material dá a sensação de domínio, mas não evita o erro na prova</td><td>Tempo de estudo mal aproveitado</td></tr>
<tr><td>Os erros se repetem em tipos parecidos: conceito vizinho, meia-verdade, generalização</td><td>Não ficava claro <i>por que</i> errou, só <i>que</i> errou</td></tr>
<tr><td>O tempo até a prova é curto e dividido com aulas e compromissos</td><td>Sem plano, o estudo vira improviso</td></tr>
</tbody>
</table>

<p align="center">Fonte: elaborado pela autora (2026).</p>


### 1.2 Objetivos

1. Organizar a semana até a prova em blocos de estudo, simulado e revisão.
2. Treinar com questões que **explicam a armadilha** em que a pessoa caiu.
3. Trazer de volta, em dias diferentes, o que foi errado (revisão espaçada).
4. Oferecer resumos interativos para recuperar o conteúdo de memória, sem apenas relê-lo.
5. Cronometrar os períodos de foco e guardar o progresso para abrir igual em qualquer aparelho.
6. Ser **reutilizável**: um módulo novo é um arquivo de dados novo, sem mexer no aplicativo.

### 1.3 Escopo

**Dentro do escopo:** plano da semana, simulados, resumos, registro de erros, pomodoro, tema claro e escuro, sincronização do progresso, integração opcional com o Google Calendar (somente dentro do Claude).

**Fora do escopo (versão 1.0):** contas de usuário, trabalho em grupo, correção de questões abertas, aplicativo nativo.

---

## 2. ELEMENTOS DO SITE

O site é uma página única. A navegação é por abas (`#hoje`, `#cronograma`, `#simulado`, `#resumos`, `#erros`, `#tecnica`, `#ajustes`), e cada aba troca o conteúdo da área principal sem recarregar a página.

### 2.1 Elementos presentes em todas as telas

<p align="center"><b>Quadro 2 – Elementos presentes em todas as telas</b></p>

<table align="center">
<thead><tr><th>Elemento</th><th>O que faz</th><th>Por que existe</th></tr></thead>
<tbody>
<tr><td><b>Cabeçalho</b> com título, subtítulo da prova e ilustração de ursinhos e arco-íris</td><td>Mostra o módulo ativo e o contexto (data da prova)</td><td>Identidade visual calma e acolhedora; estudar sob pressão se beneficia de um ambiente que não aumenta a ansiedade</td></tr>
<tr><td><b>Barra de abas</b></td><td>Leva a cada seção. A aba atual fica destacada e marcada com <code>aria-current="page"</code></td><td>Navegação previsível; cada aba responde a uma pergunta ("o que faço hoje?", "o que erro?")</td></tr>
<tr><td><b>Botão de tema</b> (sol/lua)</td><td>Alterna entre claro e escuro</td><td>Conforto visual em horários diferentes; respeita a preferência do sistema quando está em "Automático"</td></tr>
<tr><td><b>Link "Pular para o conteúdo"</b></td><td>Aparece ao receber foco do teclado e leva o foco para a área principal</td><td>Acessibilidade: quem navega pelo teclado não precisa percorrer as sete abas em toda página</td></tr>
<tr><td><b>Pomodoro</b> (botão fixo no canto, com o tempo restante)</td><td>Abre o painel do cronômetro de foco</td><td>Está sempre à mão, sem mudar de aba</td></tr>
</tbody>
</table>

<p align="center">Fonte: elaborado pela autora (2026).</p>


### 2.2 Aba **Hoje**

- **Quatro indicadores:** dias até a prova, questões respondidas, erros para revisar e pomodoros do dia.
- **Plano do dia:** lista os blocos com horário. Os blocos de estudo e de simulado têm um botão que inicia um mini-simulado dos assuntos daquele bloco.
- **Agenda (só dentro do Claude):** mostra um selo "Na sua agenda" quando o bloco já existe no Google Calendar, um botão "Pôr na agenda" quando não existe e um aviso quando há choque de horário.

*Objetivo:* reduzir a decisão. Ao abrir o site, a próxima ação já está à vista.

### 2.3 Aba **Cronograma**

- **Seletor de dias** (de domingo até a sexta da prova). No celular, rola para o lado.
- **Legenda de cores** por tipo de bloco: estudo, simulado, revisão de erros, preparação e compromisso ou rotina.
- **Nota do plano:** explica o que foi considerado (aulas, daily, sono, eventos já marcados).

*Objetivo:* tornar o plano concreto, com horário e tarefa definida para cada bloco (ver "intenções de implementação", seção 8.8).

### 2.4 Aba **Simulados**

Quatro formatos de treino e uma tabela de treino por assunto:

<p align="center"><b>Quadro 3 – Formatos de simulado</b></p>

<table align="center">
<thead><tr><th>Formato</th><th>Questões</th><th>Correção</th><th>Escolha das questões</th></tr></thead>
<tbody>
<tr><td><b>Mini do dia</b></td><td>8 a 10, dos assuntos do dia</td><td>Imediata</td><td>Por prioridade (seção 3.1)</td></tr>
<tr><td><b>Refazer erros</b></td><td>até 15</td><td>Imediata</td><td>Só as que estão pendentes de revisão (seção 3.2)</td></tr>
<tr><td><b>Simulado misto</b></td><td>30</td><td>Imediata</td><td>Distribuídas por eixo, proporcionalmente ao peso</td></tr>
<tr><td><b>Simulado completo</b></td><td>45</td><td><b>Só no final</b>, como na prova; mostra o tempo decorrido</td><td>Mesma regra do misto</td></tr>
</tbody>
</table>

<p align="center">Fonte: elaborado pela autora (2026).</p>


**Tela de uma questão:**

- **Modo "cobrir as alternativas":** o enunciado aparece sozinho e a pessoa responde mentalmente antes de pedir as alternativas.
- **Eliminar:** botão para riscar alternativas que a pessoa descarta. O sistema registra se a alternativa certa foi eliminada por engano (`elimOk`).
- **Confiança:** antes de confirmar, a pessoa marca "Tenho certeza", "Dúvida entre 2" ou "Chutei". O botão **Confirmar** só habilita depois de escolher uma alternativa **e** a confiança.
- **Correção:** mostra a explicação de cada alternativa, o **nome da armadilha** e uma dica para evitá-la. Se errou, oferece "Rever o resumo".
- **Resultado:** acertos, armadilha que mais pegou e a lista das erradas com correção.

### 2.5 Aba **Resumos**

- **Estatísticas:** assuntos revisados, dominados e ainda confusos.
- **Filtro por eixo** e **busca** por termo.
- **Um cartão por assunto** (20 no Módulo 8), que se abre como sanfona:
  - *ideia central* em uma frase;
  - **conceitos** como cartões que viram (frente: termo; verso: explicação);
  - **fórmulas**;
  - **"Não confunda"**: pares de conceitos parecidos com a diferença entre eles;
  - **teste rápido**: pergunta e resposta que só aparece quando a pessoa pede;
  - **status**: "Ainda confuso", "Quase lá" ou "Domino", que entra no cálculo de prioridade das questões;
  - botão **Treinar** que abre um mini-simulado do assunto.

### 2.6 Aba **Meus erros**

- **Perfil de armadilhas:** quantos erros de cada tipo (conceito vizinho, meia-verdade, inversão, generalização, fora de contexto).
- **Calibração:** taxa de acerto geral, quantos erros vieram com "tenho certeza" e quanto acerta quando fica em dúvida entre duas.
- **Assuntos mais fracos**, com atalho para treinar e para o resumo.
- **Lista de questões erradas** e botão **Refazer erros**.

### 2.7 Aba **Técnica**

Guia curto de como fugir da "quase certa": um passo a passo de leitura da questão, uma dica por tipo de armadilha e o formato da prova. É conteúdo estático, escrito para ser relido antes do simulado.

### 2.8 Aba **Ajustes**

<p align="center"><b>Quadro 4 – Ajustes disponíveis</b></p>

<table align="center">
<thead><tr><th>Ajuste</th><th>Descrição</th></tr></thead>
<tbody>
<tr><td><b>Tema</b></td><td>Automático, Claro ou Escuro</td></tr>
<tr><td><b>Pomodoro</b></td><td>Foco (5 a 90 min), pausa curta (1 a 30), pausa longa (5 a 60), pausa longa a cada N focos (2 a 8) e som de sino</td></tr>
<tr><td><b>Agenda</b></td><td>Estado da conexão com o Google Calendar (só no Claude)</td></tr>
<tr><td><b>Banco de dados</b></td><td>Campo para o código de sincronização (só no site publicado)</td></tr>
<tr><td><b>Módulo</b></td><td>Troca de módulo (cada um tem progresso separado), <b>Importar módulo (JSON)</b>, <b>Baixar modelo</b> e, para um módulo importado, <b>Remover este módulo</b>. Formato em <a href="COMO-CRIAR-MODULO.md">COMO-CRIAR-MODULO.md</a></td></tr>
</tbody>
</table>

<p align="center">Fonte: elaborado pela autora (2026).</p>


### 2.9 **Pomodoro**

- Três fases: **Foco**, **Pausa** e **Pausa longa**. Ao terminar uma fase, o cronômetro **espera** a pessoa iniciar a próxima.
- A contagem regressiva também aparece no título da aba do navegador.
- Ao terminar um foco completo, um sino toca (opcional), uma região `aria-live` anuncia a mudança e o pomodoro é somado ao dia.
- Pular uma fase não conta como pomodoro concluído.

### 2.10 Estudinho (mascote oficial) e a turma do Pomodoro

O mascote é a **ilustração oficial aprovada**, usada como imagem (`assets/mascotes/*.webp`), nunca redesenhada em SVG ou CSS. `src/js/estudinho.js` escolhe a pose de cada lugar: Hoje (boas-vindas), Cronograma (livro rosa), Simulados (anotando), Meus erros (pensativo), Resumos (lendo), Técnica (joinha), Ajustes (dormindo sob a lua), estados vazios (pensativo), conquistas (troféu) e Pomodoro (foco: escrevendo na mesa; pausa: relaxado na nuvem; concluído: comemorando). As imagens são decorativas (`alt=""`). Os movimentos (flutuar, respirar, pular) são só transformações CSS sobre a imagem e desligam com `prefers-reduced-motion`. **Pose nova = arte oficial nova** (peça; não desenhe). As originais ficam em `assets/mascotes/originais/`; `src/tools/separar-poses.py` e `src/tools/exportar-poses.py` geram os WebP. **Cubinho (gelinho) e Lumi (velinha) também são as artes oficiais** (GIFs aprovados guardados em `assets/mascotes/originais/cubinho-lumi-1.gif` e `-2.gif`; `src/tools/exportar-turma.py` recorta os quadros inteiros do GIF 1 em `cubinho-*.webp` e `lumi-*.webp`). O `src/js/pomo-cena.js` troca a pose conforme o progresso (`data-est` + `--p`): Cubinho inteiro, rindo, derretendo, derretido e, ao concluir, poça sorridente (na pausa ele fica na pose de sonequinha); Lumi acesa, piscando e derretida (ao concluir, com brilho suave). A troca é uma transição suave de opacidade, mais flutuar/respirar, e some com `prefers-reduced-motion`. Os quadros do GIF 2 vêm cortados, por isso não são usados. Se quiser uma pose de pausa própria para a Lumi ou etapas intermediárias, é preciso arte oficial nova.

---

## 3. REGRAS DE NEGÓCIO

### 3.1 Prioridade de uma questão

Ao montar uma sessão, cada questão recebe uma pontuação e as de maior pontuação entram primeiro. A pontuação soma:

<p align="center"><b>Quadro 5 – Termos da prioridade de uma questão</b></p>

<table align="center">
<thead><tr><th>Termo</th><th>Valor</th></tr></thead>
<tbody>
<tr><td>Peso do eixo da questão (<code>w</code>)</td><td><code>+ w × 4</code> (eixos mais pesados e mais fracos aparecem mais)</td></tr>
<tr><td>Nunca respondida</td><td><code>+ 1,5</code></td></tr>
<tr><td>Última resposta foi errada</td><td><code>+ 4</code></td></tr>
<tr><td>Última resposta foi certa <b>e hoje</b></td><td><code>− 3</code> (não repetir no mesmo dia)</td></tr>
<tr><td>Cada erro anterior</td><td><code>+ 0,8</code></td></tr>
<tr><td>Taxa de erro do assunto (com pelo menos 2 respostas)</td><td><code>+ (1 − acertos/respostas) × 2,5</code></td></tr>
<tr><td>Resumo marcado "Ainda confuso"</td><td><code>+ 1,5</code></td></tr>
<tr><td>Resumo marcado "Domino"</td><td><code>− 0,8</code></td></tr>
<tr><td>Sorteio</td><td><code>+ 0 a 1,2</code> (para o treino não ficar sempre na mesma ordem)</td></tr>
</tbody>
</table>

<p align="center">Fonte: elaborado pela autora (2026).</p>


### 3.2 Revisão espaçada de erros

Uma questão entra em **Refazer erros** quando já foi errada e:

- a **última** resposta foi errada, ou
- teve menos de **2 acertos seguidos** e a última resposta **não** foi hoje (volta em outro dia).

A fila é ordenada por prioridade: **+2** se a última resposta foi errada e **+1** se alguma vez foi errada com "tenho certeza". As 15 primeiras entram na sessão, embaralhadas.

### 3.3 Distribuição do simulado misto e completo

Para cada eixo, entram `round(N × peso do eixo)` questões (no mínimo 1), escolhidas pela pontuação da seção 3.1. O resultado é embaralhado e cortado em N (30 ou 45).

### 3.4 Tipos de alternativa

<p align="center"><b>Quadro 6 – Tipos de alternativa</b></p>

<table align="center">
<thead><tr><th>Código</th><th>Nome</th><th>O que significa</th></tr></thead>
<tbody>
<tr><td><code>ok</code></td><td>Correta</td><td>Única alternativa certa</td></tr>
<tr><td><code>viz</code></td><td>Conceito vizinho</td><td>Definição certa, mas de <b>outro</b> termo parecido</td></tr>
<tr><td><code>par</code></td><td>Meia-verdade</td><td>Verdadeira, porém incompleta ou fora do que foi pedido</td></tr>
<tr><td><code>inv</code></td><td>Inversão</td><td>Troca ordem, direção ou causa e efeito</td></tr>
<tr><td><code>abs</code></td><td>Generalização</td><td>Exagera com "sempre", "nunca", "todos"</td></tr>
<tr><td><code>ctx</code></td><td>Fora de contexto</td><td>Seria certa em outra etapa, camada ou situação</td></tr>
</tbody>
</table>

<p align="center">Fonte: elaborado pela autora (2026).</p>


### 3.5 Registro de uma resposta

Cada resposta confirmada guarda: questão, assunto, eixo, se acertou, tipo da alternativa escolhida, confiança, se a certa foi eliminada, índice escolhido, modo da sessão e hora. É gravada **primeiro no navegador** e depois enviada ao banco, se houver conexão.

---

## 4. ARQUITETURA

<p align="center"><b>Figura 1 – Arquitetura geral do sistema</b></p>

<div align="center">

```mermaid
flowchart LR
    subgraph NAV["Navegador da aluna"]
        UI["src/index.html, src/css/styles.css, src/js/app.js<br/>interface e regras (JavaScript puro)"]
        MOD["src/modulos/m8.js<br/>conteúdo do módulo"]
        LS[("localStorage<br/>progresso e ajustes")]
        UI --- MOD
        UI --- LS
    end
    subgraph VER["Vercel"]
        API["api/progress.js<br/>função serverless"]
    end
    subgraph UP["Upstash"]
        RED[("Redis<br/>um hash por coleção")]
    end
    subgraph CL["Dentro do Claude (opcional)"]
        CDB["db do artifact"]
        GCAL["Google Calendar"]
    end
    UI -->|"HTTPS + x-sync-code"| API
    API --> RED
    UI -.->|"se a página roda no Claude"| CDB
    UI -.->|"leitura e criação de eventos"| GCAL
```

</div>

<p align="center">Fonte: elaborado pela autora (2026).</p>


**Decisões principais**

- **Sem framework e sem build.** Um `src/index.html` com `src/css/styles.css` e `src/js/app.js`, e um arquivo de conteúdo. Menos peças para quebrar e para explicar.
- **Estilo com Tailwind CSS (build Play, hospedado no próprio site em `src/vendor/tailwindcss-3.4.17.js`).** O tema (cores, fontes, raios, sombras) está em `src/js/tailwind.config.js`; os componentes (botões, cartões, abas, questões, pomodoro) são classes que o JavaScript já usava, mapeadas para utilitários do Tailwind com `@apply` no bloco `<style type="text/tailwindcss">` do `src/index.html`. O *preflight* do Tailwind fica desligado para não mudar o comportamento de botões, títulos e SVGs. `src/css/styles.css` guarda só o que o Tailwind não cobre: as variáveis de cor claro/escuro, os desenhos SVG (ursinhos, nuvens, arco-íris), as cenas do pomodoro e os `@keyframes`.
- **Paleta oficial (identidade v1.2):** azul profundo `#203F9A`, rosa `#EB4797`, rosa claro `#F7ACC6`, azul céu `#94C2DA`, verde-limão `#C4E87D` (só acertos e conquistas) e areia `#EFE8E0` (fundo). Tokens no Tailwind: `estudinho.blue`, `.pink`, `.pink-light`, `.sky`, `.lime`, `.sand` (ex.: `bg-estudinho-blue`). Derivados documentados em `src/js/tailwind.config.js`, só para contraste: `ink #0F1B45` (texto sobre rosa e fundo do tema escuro), `pink-deep #AD1259` (rosa como texto sobre areia), `sand-light #FAF7F2`, `sand-dark #CFC4B6`, `lime-deep #2F5D12`, `blue-dark #1A2B66`, `gold #F2C14E`. Fontes: Fredoka (`font-heading`) e Nunito Sans (`font-body`). Botão primário: azul profundo com texto branco; secundário: rosa com texto `ink` (branco sobre rosa não passa no contraste AA). O tema escuro deriva da mesma paleta. A vitrine `src/identidade.html` mostra tudo (cores, mascote, logos, ícones, componentes); `src/tools/sync-estilos.js` a mantém igual ao site; `src/tools/gerar-assets.js` gera logos, favicon e PNGs (16, 32, 48, 180, 512). O `src/js/tailwind.config.js` precisa vir DEPOIS do script do Tailwind (testado: o Play CDN descarta config feito antes) e fica em arquivo próprio porque a CSP não permite script inline.
- **O navegador é a fonte da verdade.** O banco é uma cópia: se a rede cair, nada se perde.
- **Mesma interface de armazenamento para dois bancos.** O código chama `collection(nome).get()` e `collection(nome).doc(id).set(dados)`. No site publicado isso vai para a API da Vercel; dentro do Claude, para o banco do próprio artifact.
- **Conteúdo separado da lógica.** Para criar o Módulo 9, copia-se `src/modulos/m8.js`.

---

### 4.1 Estrutura de pastas

```text
src/                          todo o código do site
  index.html, identidade.html   páginas (o site e a página viva de identidade visual)
  css/styles.css                variáveis de cor, cenas do pomodoro, animações
  js/                           app.js (lógica), estudinho.js, pomo-cena.js, icones.js, mascotes.js,
                                tailwind.config.js, theme-init.js, identidade.js, modulos-importados.js
  lib/                          merge.js (mescla do progresso), dias.js (dias até a prova)
  modulos/                      conteúdo de cada módulo (m8.js)
  vendor/                       Tailwind 3.4.17 (Play CDN hospedado no próprio site)
  tools/                        geradores de imagens e de estilos (rodam na máquina, não no site)
  tests/                        testes (node --test src/tests/*.test.js)
api/progress.js               função serverless (a Vercel exige a pasta api/ na raiz): cadastro e progresso
assets/                       imagens: mascotes (Estudinho, Cubinho, Lumi; originais/ guarda as fontes), logo, icones
docs/                         toda a documentação
vercel.json                   build (junta src/ + assets/ em dist/) e cabeçalhos de segurança (CSP)
```

**Como a Vercel publica.** O site não tem etapa de compilação: o `buildCommand` do `vercel.json` só **copia** `src/` e `assets/` para `dist/` (sem as pastas `tests`, `tools` e `assets/mascotes/originais`), e `dist/` é o que vai ao ar. Por isso as imagens ficam em `assets/` na raiz, fora de `src/`, e as páginas continuam apontando para `assets/...`. A pasta `api/` fica na raiz porque a Vercel só reconhece funções ali.

### 4.2 Colocar o banco no ar (produção)

Feito uma vez, no painel da Vercel, sem mudar código:

1. Projeto **estudinho → Storage → Create Database → Upstash → Redis** (plano Free) e conectar ao projeto em Production, Preview e Development. Isso cria `KV_REST_API_URL` e `KV_REST_API_TOKEN`, lidas por `api/progress.js` (também aceita `UPSTASH_REDIS_REST_URL/TOKEN`).
2. **Redeploy**: variáveis novas só valem em deploys novos.
3. Em **Ajustes → Banco de dados** a pessoa digita o nome e clica em **Criar meu cadastro**. Recebe um código `XXXX-XXXX-XXXX-XXXX` (mostrado uma vez; só o hash fica no banco). O código é permanente: em outro aparelho usa-se o campo **Entrar**, nunca um novo cadastro (um novo cadastro é outra pessoa, com plano e progresso próprios).
4. Sem banco ligado, a API responde `503 banco_desligado` e o site continua funcionando só com o progresso do navegador.

`SYNC_CODE` é opcional e identifica a dona do site (acesso às coleções originais). Não é necessário para os cadastros.

**Verificação feita em 06/12/2026:** o site publicado criou um cadastro e a pessoa confirmou que o nome apareceu em Ajustes depois de recarregar. Um cadastro de teste ("Estudante") ficou gravado em `sm:users` e pode ser apagado pelo Data Browser do Upstash.

---

## 5. DIAGRAMA DE CLASSES

O código é escrito com funções e objetos simples (sem a palavra-chave `class`). Os diagramas abaixo são o **modelo conceitual**: os tipos de dados do domínio, as sessões e os serviços, com os nomes dos campos como existem no código. Os métodos listados correspondem às funções de mesmo nome em `src/index.html`. Para ficarem legíveis, o modelo está dividido em três diagramas.

### 5.1 Conteúdo do módulo

O que vem do arquivo `src/modulos/<id>.js`. É somente leitura para o aplicativo.

<p align="center"><b>Figura 2 – Diagrama de classes do conteúdo do módulo</b></p>

<div align="center">

```mermaid
classDiagram
    direction TB
    class Modulo {
        +String id
        +String nome
        +String titulo
        +String subtitulo
        +DateTime prova
        +String formatoProva
    }
    class Eixo {
        +String id
        +String n
        +Number w
    }
    class Assunto {
        +String id
        +String nome
    }
    class ResumoConteudo {
        +String ideia
        +Par[] conceitos
        +Par[] formulas
        +Trio[] confunda
        +Par[] teste
    }
    class Questao {
        +String id
        +String t
        +String q
    }
    class Alternativa {
        +String texto
        +TipoAlternativa tipo
        +String explicacao
    }
    class Dia {
        +Date d
        +String l
        +String dd
    }
    class Bloco {
        +String horario
        +TipoBloco tipo
        +String titulo
        +String descricao
        +String[] assuntos
    }
    class TipoAlternativa {
        <<enumeration>>
        ok
        viz
        par
        inv
        abs
        ctx
    }
    class TipoBloco {
        <<enumeration>>
        comp
        estudo
        simulado
        fixo
        revisao
        prep
    }

    Modulo "1" *-- "1..*" Eixo : eixos
    Eixo "1" o-- "*" Assunto : agrupa
    Assunto "1" -- "0..1" ResumoConteudo : tem
    Modulo "1" *-- "*" Questao : banco
    Questao "*" --> "1" Assunto : cobre
    Questao "1" *-- "5" Alternativa
    Alternativa --> TipoAlternativa
    Modulo "1" *-- "*" Dia : cronograma
    Dia "1" *-- "*" Bloco
    Bloco --> TipoBloco
    Bloco "*" ..> "*" Assunto : treina
```

</div>

<p align="center">Fonte: elaborado pela autora (2026).</p>


### 5.2 Progresso da aluna e sessões de estudo

O que o aplicativo cria enquanto a pessoa estuda: respostas, status dos resumos, pomodoros e a sessão em andamento.

<p align="center"><b>Figura 3 – Diagrama de classes do progresso e das sessões de estudo</b></p>

<div align="center">

```mermaid
classDiagram
    direction LR
    class SessaoSimulado {
        +ModoSessao mode
        +String title
        +String[] ids
        +Integer i
        +Resposta[] res
        +String fb
        +Integer start
        +startSession(mode, topics)
        +confirmAns()
        +nextQ()
    }
    class SeletorDeQuestoes {
        +score(q) Number
        +pick(n, filtro) String[]
        +mix(n) String[]
        +dueReview() String[]
    }
    class Resposta {
        +String id
        +String q
        +String t
        +String ax
        +Boolean ok
        +TipoAlternativa trap
        +Confianca conf
        +Boolean elimOk
        +Integer ch
        +ModoSessao mode
        +Integer ts
    }
    class StatusResumo {
        +String t
        +Status st
        +Integer ts
    }
    class PomodoroEstado {
        +Fase ph
        +Boolean run
        +Integer end
        +Integer left
        +Integer done
        +pomoStart()
        +pomoPause()
        +pomoFinish(skip)
    }
    class PomodoroConfig {
        +Integer foco
        +Integer pausa
        +Integer longa
        +Integer ciclo
        +Boolean som
    }
    class PomodoroDia {
        +String d
        +Integer n
        +Integer min
    }
    class Questao
    class Assunto
    class ModoSessao {
        <<enumeration>>
        topics
        review
        mix
        full
    }
    class Confianca {
        <<enumeration>>
        certeza
        duvida
        chute
    }
    class Status {
        <<enumeration>>
        confuso
        quase
        domino
    }
    class Fase {
        <<enumeration>>
        foco
        pausa
        longa
    }

    SessaoSimulado "1" o-- "*" Resposta : produz
    SessaoSimulado ..> SeletorDeQuestoes : usa
    SessaoSimulado --> ModoSessao
    SeletorDeQuestoes ..> Resposta : histórico
    SeletorDeQuestoes ..> StatusResumo : prioridade
    Resposta "*" --> "1" Questao
    Resposta --> Confianca
    StatusResumo "*" --> "1" Assunto
    StatusResumo --> Status
    PomodoroEstado --> Fase
    PomodoroEstado ..> PomodoroConfig : lê
    PomodoroEstado ..> PomodoroDia : soma ao terminar um foco
```

</div>

<p align="center">Fonte: elaborado pela autora (2026).</p>


### 5.3 Armazenamento e sincronização

Como o progresso chega ao banco. A interface é a mesma para os dois bancos.

<p align="center"><b>Figura 4 – Diagrama de classes do armazenamento e da sincronização</b></p>

<div align="center">

```mermaid
classDiagram
    direction LR
    class BancoDeProgresso {
        <<interface>>
        +collection(nome) Colecao
    }
    class Colecao {
        +get() Documentos
        +doc(id) Documento
    }
    class Documento {
        +set(dados)
    }
    class ClaudeDb {
        <<adapter>>
    }
    class ApiProgresso {
        <<adapter>>
        +String codigo
        +remoteDb(codigo)
        +syncPing(codigo)
    }
    class FuncaoProgress {
        <<serverless>>
        +GET colecao
        +PUT colecao e id
        +GET ping
    }
    class UpstashRedis {
        <<externo>>
        +HGETALL chave
        +HSET chave campo valor
    }
    class LocalStorage {
        <<navegador>>
        +getItem(chave)
        +setItem(chave, valor)
    }
    class Aplicacao {
        +persist()
        +saveRec(resposta)
        +cloudSet(colecao, id, dados)
    }

    BancoDeProgresso <|.. ClaudeDb
    BancoDeProgresso <|.. ApiProgresso
    BancoDeProgresso "1" *-- "*" Colecao
    Colecao "1" *-- "*" Documento
    ApiProgresso ..> FuncaoProgress : HTTPS com x-sync-code
    FuncaoProgress ..> UpstashRedis : REST
    Aplicacao ..> LocalStorage : sempre grava
    Aplicacao ..> BancoDeProgresso : grava quando conectado
```

</div>

<p align="center">Fonte: elaborado pela autora (2026).</p>


**Nomes abreviados dos campos** (como estão no código):

<p align="center"><b>Quadro 7 – Campos de armazenamento e sincronização</b></p>

<table align="center">
<thead><tr><th>Campo</th><th>Significado</th><th>Campo</th><th>Significado</th></tr></thead>
<tbody>
<tr><td><code>n</code></td><td>nome do eixo</td><td><code>w</code></td><td>peso do eixo na prova</td></tr>
<tr><td><code>d</code></td><td>data (<code>AAAA-MM-DD</code>)</td><td><code>l</code>, <code>dd</code></td><td>dia da semana, dia/mês</td></tr>
<tr><td><code>t</code></td><td>id do assunto</td><td><code>q</code></td><td>id da questão (em <code>Resposta</code>) ou enunciado (em <code>Questao</code>)</td></tr>
<tr><td><code>ax</code></td><td>id do eixo</td><td><code>ok</code></td><td>acertou?</td></tr>
<tr><td><code>trap</code></td><td>tipo da alternativa escolhida</td><td><code>conf</code></td><td>confiança</td></tr>
<tr><td><code>elimOk</code></td><td>eliminou a certa por engano?</td><td><code>ch</code></td><td>índice da alternativa escolhida</td></tr>
<tr><td><code>mode</code></td><td>modo da sessão</td><td><code>ts</code></td><td>hora em milissegundos</td></tr>
<tr><td><code>st</code></td><td>status do resumo</td><td><code>fb</code></td><td>correção imediata (<code>now</code>) ou no fim (<code>end</code>)</td></tr>
<tr><td><code>ph</code></td><td>fase do pomodoro</td><td><code>run</code>, <code>end</code>, <code>left</code>, <code>done</code></td><td>rodando, fim previsto, tempo restante, focos feitos</td></tr>
<tr><td><code>n</code>, <code>min</code> (em <code>PomodoroDia</code>)</td><td>pomodoros e minutos do dia</td><td></td><td></td></tr>
</tbody>
</table>

<p align="center">Fonte: elaborado pela autora (2026).</p>


**Como ler**

- Losango preenchido (`*--`): composição, a parte não existe sem o todo (um `Dia` sem `Modulo` não faz sentido).
- Losango vazio (`o--`): agregação.
- Linha tracejada com seta (`..>`): dependência de uso.
- Setas com triângulo vazio tracejado (`<|..`): implementação de uma interface.

---

## 6. DIAGRAMAS DE ATIVIDADE

### 6.1 Uma sessão de simulado

Cobre desde a escolha do formato até o resultado e a revisão. O trecho em que a pessoa "pensa antes de ver as alternativas" só existe quando o modo **cobrir as alternativas** está ligado (o padrão).

<p align="center"><b>Figura 5 – Diagrama de atividade de uma sessão de simulado</b></p>

<div align="center">

```mermaid
flowchart TD
    I(("Início")) --> A["Aluna escolhe o formato:<br/>mini, refazer erros, misto ou completo"]
    A --> B["Aplicação calcula a pontuação de cada questão<br/>e seleciona as N de maior prioridade"]
    B --> C["Aplicação mostra o enunciado da questão i de N"]
    C --> D{"Modo cobrir<br/>alternativas ligado?"}
    D -- sim --> E["Aluna responde mentalmente<br/>e pede as alternativas"]
    D -- não --> F
    E --> F["Aplicação mostra as 5 alternativas"]
    F --> G["Aluna elimina alternativas<br/>(opcional)"]
    G --> H["Aluna escolhe uma alternativa<br/>e marca a confiança"]
    H --> J{"Alternativa e<br/>confiança escolhidas?"}
    J -- não --> H
    J -- sim --> K["Aluna confirma"]
    K --> L["Aplicação cria o registro da Resposta<br/>e grava no localStorage"]
    L --> M{"Banco de dados<br/>conectado?"}
    M -- sim --> N["Aplicação envia a Resposta ao banco"]
    M -- não --> O
    N --> O{"Correção<br/>imediata?"}
    O -- sim --> P["Aplicação mostra a explicação,<br/>o nome da armadilha e a dica"]
    P --> Q{"Errou?"}
    Q -- sim --> R["Oferece Rever o resumo<br/>do assunto"]
    Q -- não --> S
    R --> S{"Há mais<br/>questões?"}
    O -- "não (simulado completo)" --> S
    S -- sim --> C
    S -- não --> T["Aplicação mostra o resultado:<br/>acertos, armadilha mais frequente<br/>e correção das erradas"]
    T --> U{"Aluna quer<br/>refazer os erros?"}
    U -- sim --> A
    U -- não --> V(((" Fim ")))
```

</div>

<p align="center">Fonte: elaborado pela autora (2026).</p>


### 6.2 Abertura da página e sincronização do progresso

Mostra como o navegador e o banco chegam ao mesmo estado.

<p align="center"><b>Figura 6 – Diagrama de atividade da abertura da página e da sincronização do progresso</b></p>

<div align="center">

```mermaid
flowchart TD
    I(("Início")) --> A["Aluna abre o site"]
    A --> B["Aplicação carrega do localStorage:<br/>respostas, resumos, pomodoros e ajustes"]
    B --> C["Aplicação desenha a tela com os dados locais"]
    C --> D{"A página roda<br/>dentro do Claude?"}
    D -- sim --> E["Usa o banco do Claude"]
    D -- não --> F{"Há código de<br/>sincronização salvo?"}
    F -- não --> Z["Fica só no navegador<br/>(aviso: salvo só neste navegador)"]
    F -- sim --> G["Usa a API /api/progress"]
    E --> H
    G --> H["Baixa as coleções:<br/>respostas, extras, resumos e pomodoros"]
    H --> J{"Deu certo?"}
    J -- não --> K["Mostra aviso de erro<br/>e mantém os dados locais"]
    J -- sim --> L["Mescla:<br/>respostas por união de ids,<br/>resumo pelo carimbo mais novo,<br/>pomodoros pelo maior valor do dia"]
    L --> M["Grava o resultado no localStorage"]
    M --> N["Envia ao banco o que ele ainda não tem"]
    N --> O["Atualiza a tela e o aviso de sincronização"]
    O --> W(((" Fim ")))
    Z --> W
    K --> W
```

</div>

<p align="center">Fonte: elaborado pela autora (2026).</p>


### 6.3 Pomodoro

<p align="center"><b>Figura 7 – Diagrama de atividade do pomodoro</b></p>

<div align="center">

```mermaid
flowchart TD
    I(("Início")) --> A["Fase atual: Foco, parado"]
    A --> B["Aluna toca em Iniciar"]
    B --> C["Cronômetro conta regressivamente<br/>e atualiza o título da aba"]
    C --> D{"Aluna pausou<br/>ou pulou?"}
    D -- pausou --> P["Guarda o tempo restante"]
    P --> B
    D -- pulou --> F
    D -- "tempo acabou" --> E["Toca o sino (se ligado)<br/>e anuncia a mudança de fase"]
    E --> F{"Fase era Foco<br/>e não foi pulada?"}
    F -- sim --> G["Soma 1 pomodoro e os minutos ao dia<br/>e envia ao banco, se conectado"]
    F -- não --> H
    G --> H{"Terminou uma fase<br/>de Foco?"}
    H -- sim --> J{"Número de focos<br/>é múltiplo do ciclo?"}
    J -- sim --> K["Próxima fase: Pausa longa"]
    J -- não --> L["Próxima fase: Pausa"]
    H -- "não (era pausa)" --> M["Próxima fase: Foco"]
    K --> N["Fica parado, esperando a aluna iniciar"]
    L --> N
    M --> N
    N --> B
```

</div>

<p align="center">Fonte: elaborado pela autora (2026).</p>


---

## 7. DIAGRAMA DE ENTIDADE E RELACIONAMENTO

O modelo tem duas partes:

- **Conteúdo do módulo** (`MODULO`, `EIXO`, `ASSUNTO`, `DIA`, `BLOCO`, `QUESTAO`, `ALTERNATIVA`, `RESUMO_CONTEUDO`): vem do arquivo `src/modulos/<id>.js`, é lido pelo navegador e **não é gravado no banco**.
- **Progresso da aluna:** `RESPOSTA`, `STATUS_RESUMO` e `POMODORO_DIA`, que são gravados no `localStorage` e no banco.

<p align="center"><b>Figura 8 – Diagrama de entidade e relacionamento</b></p>

<div align="center">

```mermaid
erDiagram
    MODULO ||--|{ EIXO : "tem 5"
    MODULO ||--|{ DIA : "cronograma"
    MODULO ||--|{ QUESTAO : "banco"
    EIXO ||--|{ ASSUNTO : "agrupa"
    DIA ||--|{ BLOCO : "contém"
    BLOCO }o--o{ ASSUNTO : "treina"
    QUESTAO ||--|{ ALTERNATIVA : "tem 5"
    QUESTAO }o--|| ASSUNTO : "cobre"
    ASSUNTO ||--o| RESUMO_CONTEUDO : "tem"

    QUESTAO ||--o{ RESPOSTA : "é respondida em"
    ASSUNTO ||--o{ STATUS_RESUMO : "é avaliado em"

    MODULO {
        string id PK
        string nome
        string titulo
        datetime prova
        string formatoProva
    }
    EIXO {
        string id PK
        string modulo_id FK
        string nome
        float peso
    }
    ASSUNTO {
        string id PK
        string eixo_id FK
        string nome
    }
    DIA {
        date data PK
        string rotulo
    }
    BLOCO {
        string horario
        string tipo
        string titulo
        string descricao
    }
    QUESTAO {
        string id PK
        string assunto_id FK
        string enunciado
    }
    ALTERNATIVA {
        int posicao
        string texto
        string tipo
        string explicacao
    }
    RESUMO_CONTEUDO {
        string assunto_id PK
        string ideia
        json conceitos
        json formulas
        json confunda
        json teste
    }
    RESPOSTA {
        string id PK
        string q FK
        string t FK
        string ax FK
        boolean ok
        string trap
        string conf
        boolean elimOk
        int ch
        string mode
        int ts
    }
    STATUS_RESUMO {
        string t PK
        string st
        int ts
    }
    POMODORO_DIA {
        string d PK
        int n
        int min
    }
```

</div>

<p align="center">Fonte: elaborado pela autora (2026).</p>


### 7.1 Como o progresso é guardado no Redis

Cada coleção é um **hash** do Redis. A chave é `sm:<coleção>`, o campo é o `id` do documento e o valor é o documento em JSON.

<p align="center"><b>Quadro 8 – Coleções do Redis e entidades correspondentes</b></p>

<table align="center">
<thead><tr><th>Coleção (chave no Redis)</th><th>Campo (id)</th><th>Valor</th><th>Entidade</th></tr></thead>
<tbody>
<tr><td><code>sm:respostas</code></td><td><code>&lt;carimbo&gt;-&lt;id da questão&gt;</code></td><td>Resposta em JSON</td><td><code>RESPOSTA</code></td></tr>
<tr><td><code>sm:resumos</code></td><td>id do assunto</td><td><code>{t, st, ts}</code></td><td><code>STATUS_RESUMO</code></td></tr>
<tr><td><code>sm:pomodoros</code></td><td>data <code>AAAA-MM-DD</code></td><td><code>{d, n, min}</code></td><td><code>POMODORO_DIA</code></td></tr>
<tr><td><code>sm:extras</code></td><td>id da questão</td><td>Questão extra criada dentro do Claude</td><td><code>QUESTAO</code> (opcional)</td></tr>
</tbody>
</table>

<p align="center">Fonte: elaborado pela autora (2026).</p>


**Módulos diferentes:** o Módulo 8 usa os nomes acima. Os demais módulos usam o prefixo do próprio id, por exemplo `sm:m9-respostas`. Assim, o progresso de cada módulo fica separado, sem coluna extra.

**Por que hash e não tabelas:** o acesso é sempre "todas as respostas deste módulo" ou "gravar uma resposta". Não há consultas cruzadas nem junções, e o volume é pequeno (centenas de registros). O Redis atende isso sem esquema fixo.

**Integridade:** as chaves estrangeiras (`q`, `t`, `ax`) apontam para o conteúdo do módulo, que está no navegador, e não para outras tabelas. O banco, portanto, **não impõe** essas relações; o aplicativo ignora registros que apontam para uma questão ou assunto inexistente.

---

## 8. FUNDAMENTAÇÃO DAS METODOLOGIAS DE ESTUDO

As escolhas de projeto do site seguem o que a pesquisa em psicologia cognitiva e educação mostra sobre aprendizagem de longo prazo. A referência de base é a revisão de Dunlosky e colegas (2013), que avaliou dez técnicas de estudo e classificou como de **alta utilidade** a prática de recuperação (testes) e a prática distribuída, e como de **baixa utilidade** a releitura e o grifar.

### 8.1 Prática de recuperação (efeito do teste)

**A ideia:** tentar lembrar uma informação fortalece a memória mais do que estudar a mesma informação outra vez. Roediger e Karpicke (2006) mostraram que estudantes que fizeram um teste de recordação lembraram mais, uma semana depois, do que os que releram o texto, embora os que releram esperassem lembrar mais. Karpicke e Blunt (2011) repetiram o efeito comparando recuperação com a construção de mapas conceituais.

**No site:** todo o **Simulados**; o modo **cobrir as alternativas** (a pessoa responde de memória antes de ver as opções); os **cartões** e o **teste rápido** dos Resumos, que só mostram a resposta quando a pessoa pede.

### 8.2 Prática distribuída (espaçamento)

**A ideia:** distribuir o estudo em dias diferentes produz retenção maior do que concentrá-lo em uma sessão. A revisão quantitativa de Cepeda et al. (2006) reuniu centenas de comparações e encontrou vantagem consistente do espaçamento, e a tradição remonta às curvas de esquecimento de Ebbinghaus (1885).

**No site:** a regra de **Refazer erros** (seção 3.2) só traz de volta, em **outro dia**, o que ainda não tem dois acertos seguidos; a pontuação desconta em 3 pontos a questão acertada hoje; o **cronograma** repete o mesmo eixo em dias diferentes.

### 8.3 Intercalação

**A ideia:** misturar tipos de problema na mesma sessão, em vez de estudar um tipo por vez, ajuda a pessoa a identificar *qual* ferramenta aplicar. Rohrer e Taylor (2007) observaram, em matemática, desempenho muito melhor no teste final de quem praticou em ordem mista. Kornell e Bjork (2008) encontraram vantagem de intercalar categorias ao aprender conceitos, mesmo quando os participantes achavam o contrário.

**No site:** o **simulado misto e o completo** distribuem as questões por eixo; o **mini intercalado** do cronograma junta assuntos diferentes (por exemplo PCA e k-means); a distribuição segue o peso de cada eixo.

### 8.4 Dificuldades desejáveis

**A ideia:** condições que tornam o estudo *mais trabalhoso no momento* (espaçar, intercalar, testar-se) costumam melhorar o aprendizado de longo prazo, embora pareçam piores enquanto se estuda (Bjork, 1994).

**No site:** é a justificativa de tudo acima. O site propõe de propósito uma experiência menos "confortável" que a releitura, e explica isso na aba **Técnica**.

### 8.5 Feedback e correção das alternativas erradas

**A ideia:** num teste de múltipla escolha, ver alternativas erradas pode deixar a pessoa lembrar delas como se fossem verdade; o **feedback com a resposta correta** reduz esse efeito negativo e aumenta o benefício do teste (Butler e Roediger, 2008).

**No site:** a **correção explica cada alternativa**, não só a certa; o simulado completo, que adia a correção para o fim, mostra tudo no resultado.

### 8.6 Confiança, metacognição e hipercorreção

**A ideia:** as pessoas nem sempre sabem o que sabem. Erros cometidos com **alta confiança** são, paradoxalmente, os mais bem corrigidos quando há feedback, o chamado **efeito de hipercorreção** (Butterfield e Metcalfe, 2001). Isso torna esses erros os mais valiosos de revisar.

**No site:** a marcação **Tenho certeza / Dúvida entre 2 / Chutei** antes de confirmar; a aba **Meus erros** mostra quantos erros vieram com certeza e a taxa de acerto quando ficou em dúvida; a fila de **Refazer erros** dá prioridade aos erros de "certeza".

### 8.7 Análise de erros por tipo de armadilha

**A ideia:** transformar o erro em informação. Os cinco tipos de alternativa errada (seção 3.4) funcionam como um **vocabulário** para a pessoa perceber seus próprios padrões. Esta é uma **decisão de projeto** inspirada no feedback elaborado e na metacognição; a taxonomia específica de cinco tipos foi criada para este módulo e **não** vem de um estudo publicado.

**No site:** o nome da armadilha na correção, o **perfil de armadilhas** em **Meus erros** e a dica por tipo na aba **Técnica**.

### 8.8 Planejamento concreto (intenções de implementação)

**A ideia:** decidir de antemão *quando e onde* fará uma tarefa ("às 9h, em casa, vou fazer o mini de PCA") aumenta a chance de a pessoa realmente fazê-la, em comparação com apenas ter a meta (Gollwitzer, 1999).

**No site:** o **cronograma** dá horário e tarefa a cada bloco; o botão em cada bloco já abre o simulado correspondente; a integração com o **Google Calendar** coloca o bloco na agenda real.

### 8.9 Pomodoro

**A ideia:** alternar períodos de foco com pausas curtas. A técnica foi proposta por Francesco Cirillo no fim dos anos 1980 e **não** tem, como pacote, uma base experimental forte. O que existe é evidência indireta: Ariga e Lleras (2011) mostraram que **pausas breves** ajudaram a manter o desempenho em uma tarefa longa de atenção. Por isso o site trata o pomodoro como **ferramenta de organização do tempo**, com durações configuráveis, e não como método comprovado.

**No site:** o painel do **Pomodoro** com foco, pausa e pausa longa configuráveis, a contagem de pomodoros por dia e o indicador na aba **Hoje**.

### 8.10 Sono

**A ideia:** o sono ajuda a consolidar memórias recém-aprendidas (Diekelmann e Born, 2010). Cortar o sono na véspera para estudar mais tende a prejudicar mais do que ajudar.

**No site:** o cronograma reserva horário para dormir em **todas as noites** (meta de 8 horas) e a revisão final não traz conteúdo novo.

### 8.11 Por que os resumos não são para reler

Dunlosky et al. (2013) classificam releitura e grifar como técnicas de baixa utilidade. Por isso a aba **Resumos** foi desenhada para **recuperação**: o verso do cartão fica escondido, o teste rápido pede a resposta antes de mostrá-la, e a seção "Não confunda" ataca diretamente o erro de conceito vizinho.

### 8.12 Resumo das metodologias

<p align="center"><b>Quadro 9 – Elementos do site, princípios de estudo e referências principais</b></p>

<table align="center">
<thead><tr><th>Elemento do site</th><th>Princípio</th><th>Referência principal</th></tr></thead>
<tbody>
<tr><td>Simulados, cobrir alternativas, cartões, teste rápido</td><td>Prática de recuperação</td><td>Roediger e Karpicke (2006); Karpicke e Blunt (2011)</td></tr>
<tr><td>Refazer erros, revisão em outro dia</td><td>Prática distribuída</td><td>Cepeda et al. (2006); Ebbinghaus (1885)</td></tr>
<tr><td>Simulado misto e completo, mini intercalado</td><td>Intercalação</td><td>Rohrer e Taylor (2007); Kornell e Bjork (2008)</td></tr>
<tr><td>Estudo "menos confortável" que reler</td><td>Dificuldades desejáveis</td><td>Bjork (1994)</td></tr>
<tr><td>Explicação por alternativa</td><td>Feedback em testes de múltipla escolha</td><td>Butler e Roediger (2008)</td></tr>
<tr><td>Confiança e prioridade de erros com certeza</td><td>Metacognição e hipercorreção</td><td>Butterfield e Metcalfe (2001)</td></tr>
<tr><td>Tipos de armadilha</td><td>Análise de erros (decisão de projeto)</td><td>Sem estudo específico</td></tr>
<tr><td>Cronograma e agenda</td><td>Intenções de implementação</td><td>Gollwitzer (1999)</td></tr>
<tr><td>Pomodoro</td><td>Pausas breves (evidência indireta)</td><td>Ariga e Lleras (2011); Cirillo</td></tr>
<tr><td>Hora de dormir em todas as noites do plano</td><td>Consolidação da memória</td><td>Diekelmann e Born (2010)</td></tr>
<tr><td>Resumos para recuperar, não reler</td><td>Técnicas de baixa utilidade</td><td>Dunlosky et al. (2013)</td></tr>
</tbody>
</table>

<p align="center">Fonte: elaborado pela autora (2026).</p>


> **Cautela:** a maior parte desses estudos usa estudantes universitários em laboratório ou em sala de aula, com materiais e prazos diferentes dos de uma prova real. Os efeitos são consistentes, mas o tamanho do benefício varia de pessoa para pessoa e de conteúdo para conteúdo. O site aplica os princípios; ele não garante nota.

---

## 9. REFERÊNCIA DA API

Endpoint único: `/api/progress` (função serverless Node.js na Vercel).

**Autenticação e cadastro:** cada pessoa cria o seu cadastro em `POST /api/progress?register=1` (corpo `{"nome":"..."}`) e recebe um código pessoal no formato `XXXX-XXXX-XXXX-XXXX`. O código é mostrado uma única vez; no banco fica só o *hash* dele (`sm:users`), nunca o código. Todos os outros pedidos precisam do cabeçalho `x-sync-code` com o código pessoal. Cada pessoa só enxerga os próprios dados (`sm:u:<id>:<coleção>`). O código da dona do site (variável de ambiente `SYNC_CODE`, comparado por *hash* SHA-256 em tempo constante) continua valendo e usa as coleções antigas (`sm:<coleção>`).

**Limites do cadastro:** 5 cadastros por hora por IP (`429`), no máximo 2000 pessoas (`503`), nome com até 30 caracteres (sinais `<` e `>` são removidos), 4000 documentos por coleção e 16 KB por pedido. O banco guarda o nome escolhido, a data do cadastro e o progresso da pessoa; peça aos usuários para não usarem o nome completo se não quiserem.

<p align="center"><b>Quadro 10 – Pontos de acesso da API</b></p>

<table align="center">
<thead><tr><th>Método e URL</th><th>Corpo</th><th>Resposta de sucesso</th></tr></thead>
<tbody>
<tr><td><code>POST /api/progress?register=1</code></td><td><code>{"nome":"Ana"}</code></td><td><code>200 {"ok":true,"code":"XXXX-XXXX-XXXX-XXXX","nome":"Ana"}</code></td></tr>
<tr><td><code>GET /api/progress?ping=1</code></td><td>n/d</td><td><code>200 {"ok":true,"configured":true,"owner":false,"nome":"Ana"}</code></td></tr>
<tr><td><code>GET /api/progress?col=&lt;coleção&gt;</code></td><td>n/d</td><td><code>200 {"docs":[{"id":"…","data":{…}}]}</code></td></tr>
<tr><td><code>PUT /api/progress?col=&lt;coleção&gt;&amp;id=&lt;id&gt;</code></td><td>Objeto JSON de até 16 KB</td><td><code>200 {"ok":true}</code></td></tr>
</tbody>
</table>

<p align="center">Fonte: elaborado pela autora (2026).</p>


**Validações**

<p align="center"><b>Quadro 11 – Regras dos campos da API</b></p>

<table align="center">
<thead><tr><th>Campo</th><th>Regra</th></tr></thead>
<tbody>
<tr><td><code>col</code></td><td><code>^[a-z0-9-]{1,40}$</code></td></tr>
<tr><td><code>id</code></td><td><code>^[\w.:-]{1,100}$</code></td></tr>
<tr><td>corpo</td><td>Objeto JSON (não lista), até 16 KB</td></tr>
</tbody>
</table>

<p align="center">Fonte: elaborado pela autora (2026).</p>


**Erros**

<p align="center"><b>Quadro 12 – Códigos de erro da API</b></p>

<table align="center">
<thead><tr><th>Código</th><th><code>error</code></th><th>Quando</th></tr></thead>
<tbody>
<tr><td>400</td><td><code>colecao</code>, <code>id</code>, <code>corpo</code></td><td>Parâmetro ou corpo inválido</td></tr>
<tr><td>401</td><td><code>codigo</code></td><td>Código ausente ou errado</td></tr>
<tr><td>405</td><td><code>metodo</code></td><td>Método diferente de GET e PUT</td></tr>
<tr><td>413</td><td><code>grande</code></td><td>Corpo acima de 16 KB</td></tr>
<tr><td>500</td><td><code>falha</code></td><td>Erro ao falar com o Redis</td></tr>
<tr><td>503</td><td><code>banco_desligado</code></td><td>Variáveis do Upstash ausentes</td></tr>
</tbody>
</table>

<p align="center">Fonte: elaborado pela autora (2026).</p>


Toda resposta traz `Cache-Control: no-store`.

---

## 10. SEGURANÇA, PRIVACIDADE E ACESSIBILIDADE

### 10.1 Segurança

- **Controle de acesso:** código pessoal por usuário (guardado no banco só como *hash*) e, no aparelho, no `localStorage`; quem perde o código perde o acesso aos dados, porque não há recuperação por e-mail. A dona do site tem também o `SYNC_CODE` (variável de ambiente). Não há conta com senha nem login social.
- **Cabeçalhos HTTP** (`vercel.json`): `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` e `Permissions-Policy` sem câmera, microfone e localização.
- **HTTPS** com HSTS, fornecido pela Vercel.
- **Entradas validadas** na API (nome da coleção, id, tamanho e tipo do corpo).
- **Sem dependências externas** no servidor: a função usa só o que o Node já traz.

### 10.2 Privacidade

- O repositório e o site são **públicos**. Compromissos pessoais do cronograma foram trocados por "Compromisso pessoal".
- O código de sincronização e as chaves do banco **não** estão no repositório.
- O progresso (respostas, resumos, pomodoros) só chega ao banco quando a pessoa conecta o aparelho com o código.

### 10.3 Acessibilidade

- Idioma da página (`lang="pt-BR"`), um único `h1` e títulos em ordem.
- Todos os botões e campos têm nome acessível; as imagens decorativas são ocultadas dos leitores de tela.
- **Link "Pular para o conteúdo"** e foco movido ao título ao trocar de aba.
- Região `aria-live` para avisar o fim de cada fase do pomodoro.
- Contraste de texto conferido nos temas claro e escuro (nenhum par abaixo de 4,5:1 em corpo de texto).
- Respeita `prefers-reduced-motion` e `prefers-color-scheme`.
- Alvos de toque de pelo menos 44 px na navegação.

---

## 11. QUALIDADE E VALIDAÇÃO

<p align="center"><b>Quadro 13 – Verificações de qualidade e resultados</b></p>

<table align="center">
<thead><tr><th>Verificação</th><th>Resultado</th></tr></thead>
<tbody>
<tr><td>Exploração de todas as abas, no site publicado</td><td>Sem erros no console</td></tr>
<tr><td>Fluxo completo do simulado (iniciar, responder, confirmar, resultado, refazer erros, ir ao resumo)</td><td>Funciona</td></tr>
<tr><td>Celular (375 px de largura)</td><td>Sem rolagem horizontal, exceto o seletor de dias, que é de propósito. Um defeito de sobreposição do título foi corrigido</td></tr>
<tr><td>Contraste de cores (877 textos, 7 telas, 2 temas)</td><td>Nenhuma falha</td></tr>
<tr><td>API: sem código, coleção inválida, corpo inválido, método não permitido</td><td>401, 400, 400 e 405, como previsto</td></tr>
<tr><td>Dois aparelhos: respostas e resumos gravados em um aparecem no outro</td><td>Funciona</td></tr>
<tr><td>Cabeçalhos de segurança no site publicado</td><td>Presentes</td></tr>
</tbody>
</table>

<p align="center">Fonte: elaborado pela autora (2026).</p>


**Melhorias feitas na última rodada:** link para pular ao conteúdo, foco no título ao navegar, descrição da página, cor do tema do navegador e pré-visualização ao compartilhar o link, além dos cabeçalhos de segurança.

**Testes automatizados:** `node --test src/tests/api.test.js src/tests/modulos.test.js src/tests/merge.test.js src/tests/e2e.test.js src/tests/identidade.test.js src/tests/dias.test.js` (75 testes: API, conteúdo dos módulos, mescla do progresso, cálculo dos dias até a prova, ponta a ponta no navegador e identidade visual, incluindo a existência de todas as imagens dos mascotes). O teste de ponta a ponta que depende da data (dias até a prova) só vale até 11/12/2026.

---

## 12. LIMITAÇÕES E EVOLUÇÃO

<p align="center"><b>Quadro 14 – Limitações e evolução possível</b></p>

<table align="center">
<thead><tr><th>Limitação</th><th>Evolução possível</th></tr></thead>
<tbody>
<tr><td>Cadastro por código pessoal, sem e-mail nem senha (quem perde o código perde os dados)</td><td>Login por conta, com recuperação</td></tr>
<tr><td>Tailwind no build Play (gera o CSS no navegador, ~400 KB de script)</td><td>Compilar o CSS com o Tailwind CLI (sem mexer no HTML)</td></tr>
<tr><td>Sem testes automatizados</td><td>Testes unitários da pontuação, da revisão espaçada e da mescla; um teste de ponta a ponta do simulado</td></tr>
<tr><td>Em conflito, o resumo mais novo vence ("último que escreve ganha")</td><td>Modelo de mesclagem por campo, se houver mais de uma pessoa</td></tr>
<tr><td>Banco de questões escrito à mão (82 questões, 20 resumos)</td><td>Importação de questões por arquivo; geração assistida com revisão humana</td></tr>
<tr><td>Espaçamento simples (2 acertos seguidos em dias diferentes)</td><td>Intervalos crescentes (1, 3, 7 dias) por questão</td></tr>
<tr><td>Sem exportação de backup</td><td>Botão "Exportar e importar" do progresso em JSON</td></tr>
<tr><td>A integração com o Google Calendar só existe dentro do Claude</td><td>Autorização OAuth própria no site publicado</td></tr>
</tbody>
</table>

<p align="center">Fonte: elaborado pela autora (2026).</p>


---

## 13. REFERÊNCIAS

ARIGA, Atsunori; LLERAS, Alejandro. Brief and rare mental "breaks" keep you focused: deactivation and reactivation of task goals preempt vigilance decrements. **Cognition**, Amsterdam, v. 118, n. 3, p. 439-443, 2011.

BJORK, Robert A. Memory and metamemory considerations in the training of human beings. *In*: METCALFE, Janet; SHIMAMURA, Arthur P. (ed.). **Metacognition**: knowing about knowing. Cambridge, MA: MIT Press, 1994. p. 185-205.

BUTLER, Andrew C.; ROEDIGER, Henry L. Feedback enhances the positive effects and reduces the negative effects of multiple-choice testing. **Memory & Cognition**, New York, v. 36, n. 3, p. 604-616, 2008.

BUTTERFIELD, Brady; METCALFE, Janet. Errors committed with high confidence are hypercorrected. **Journal of Experimental Psychology: Learning, Memory, and Cognition**, Washington, v. 27, n. 6, p. 1491-1494, 2001.

CEPEDA, Nicholas J.; PASHLER, Harold; VUL, Edward; WIXTED, John T.; ROHRER, Doug. Distributed practice in verbal recall tasks: a review and quantitative synthesis. **Psychological Bulletin**, Washington, v. 132, n. 3, p. 354-380, 2006.

CIRILLO, Francesco. **The Pomodoro Technique**. [*S. l.*]: [*s. n.*], 2006. Descrição da técnica pelo autor; sem avaliação experimental própria.

DIEKELMANN, Susanne; BORN, Jan. The memory function of sleep. **Nature Reviews Neuroscience**, London, v. 11, n. 2, p. 114-126, 2010.

DUNLOSKY, John *et al*. Improving students' learning with effective learning techniques: promising directions from cognitive and educational psychology. **Psychological Science in the Public Interest**, Thousand Oaks, v. 14, n. 1, p. 4-58, 2013.

EBBINGHAUS, Hermann. **Über das Gedächtnis**: Untersuchungen zur experimentellen Psychologie. Leipzig: Duncker & Humblot, 1885.

GOLLWITZER, Peter M. Implementation intentions: strong effects of simple plans. **American Psychologist**, Washington, v. 54, n. 7, p. 493-503, 1999.

KARPICKE, Jeffrey D.; BLUNT, Janell R. Retrieval practice produces more learning than elaborative studying with concept mapping. **Science**, Washington, v. 331, n. 6018, p. 772-775, 2011.

KORNELL, Nate; BJORK, Robert A. Learning concepts and categories: is spacing the "enemy of induction"? **Psychological Science**, Thousand Oaks, v. 19, n. 6, p. 585-592, 2008.

MERMAID. **Mermaid**: diagramming and charting tool. [*S. l.*], [20--?]. Disponível em: https://mermaid.js.org/. Acesso em: 6 dez. 2026.

ROEDIGER, Henry L.; KARPICKE, Jeffrey D. Test-enhanced learning: taking memory tests improves long-term retention. **Psychological Science**, Thousand Oaks, v. 17, n. 3, p. 249-255, 2006.

ROHRER, Doug; TAYLOR, Kelli. The shuffling of mathematics problems improves learning. **Instructional Science**, Dordrecht, v. 35, n. 6, p. 481-498, 2007.
