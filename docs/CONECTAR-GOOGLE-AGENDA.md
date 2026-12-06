# Conectar o Google Agenda fora do Claude

Dentro do Claude, a agenda usa o conector do Google Calendar da sua conta. Fora dele (no site da Vercel), o Estudinho fala direto com o Google, pelo seu navegador. Para isso o Google precisa conhecer o app: você cria um **ID de cliente** (é público, não é senha). Isso é feito uma vez.

## O que o app faz e não faz

- Pede **só leitura** dos eventos ao conectar. A permissão para **criar** eventos só é pedida quando você toca em "Pôr na agenda".
- O acesso (token) dura cerca de 1 hora e fica **só na memória da página**: não vai para o `localStorage`, para o servidor do site nem para o banco. Ao recarregar, é preciso conectar de novo.
- Nunca apaga nem altera eventos que já existem. Só lê e cria.
- "Desconectar" em Ajustes revoga o acesso no Google.

## Passo a passo (console do Google Cloud)

1. Entre em https://console.cloud.google.com com a sua conta Google e crie um projeto (por exemplo, "Estudinho").
2. **APIs e serviços → Biblioteca**: procure **Google Calendar API** e clique em **Ativar**.
3. **APIs e serviços → Tela de consentimento OAuth**: tipo **Externo**, preencha o nome do app (Estudinho) e o seu e-mail. Em **Usuários de teste**, adicione o seu próprio e-mail. Enquanto o app estiver em modo de teste, só os e-mails dessa lista conseguem conectar, e o Google mostra o aviso "app não verificado": clique em **Avançado → Continuar**.
4. **APIs e serviços → Credenciais → Criar credenciais → ID do cliente OAuth**: tipo **Aplicativo da Web**. Em **Origens JavaScript autorizadas**, adicione:
   - `https://estudinho.vercel.app`
   - `https://simulados-modulo-8.vercel.app` (o endereço antigo, se ainda usar)
   - `http://localhost:8768` (opcional, para testar no computador)
   Não preencha "URIs de redirecionamento".
5. Copie o **ID do cliente** (termina em `.apps.googleusercontent.com`). **Não copie nem use o "segredo do cliente"**: o app não precisa dele.
6. No Estudinho: **Ajustes → Agenda**, cole o ID, toque em **Salvar ID** e depois em **Conectar agenda** (em Hoje ou Cronograma). Faça isso em cada aparelho: o ID fica salvo só no navegador de cada um.

## Problemas comuns

| Mensagem | O que fazer |
|---|---|
| "Não consegui carregar o login do Google" | Um bloqueador de anúncios ou rede pode estar barrando `accounts.google.com`. Libere e tente de novo. |
| "O Google recusou o pedido" | Confira se a Google Calendar API está **ativada** no projeto e se o seu e-mail está em **Usuários de teste**. |
| Erro `origin_mismatch` na janela do Google | O endereço do site não está em **Origens JavaScript autorizadas** (passo 4). |
| "A conexão com o Google expirou" | Normal depois de cerca de 1 hora. Toque em **Conectar de novo**. |
