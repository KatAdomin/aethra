# Aethra na Square Cloud (pago no Pix): passo a passo

Este guia coloca o servidor online do Aethra na **Square Cloud**, que aceita **Pix**. Recomendo o plano **Standard (a partir de R$ 44,99/mês)**: 2 GB de RAM e domínio próprio.
O mesmo endereço entrega o jogo e o WebSocket, então os jogadores só abrem o link e jogam.

As contas e os dados do jogo ficam em um banco **Postgres grátis do Neon**. Ele não depende do disco da hospedagem, então nada se perde quando você reenvia o jogo.

> ⚠️ **Antes de começar:**
> - Testei este pacote em uma **simulação local** da Square Cloud: zip extraído, `npm install`, `PORT` definido pela plataforma, proxy com `X-Forwarded-For`, navegador conectando sozinho e criando conta e personagem. Na **própria** Square Cloud ainda não testei, porque não tenho conta lá. Os passos 6 e 7 servem para você confirmar que tudo funciona.
> - Também **não medi** quantos jogadores simultâneos o plano aguenta. Na simulação, o servidor parado usou cerca de 65 MB de RAM.
> - No **Pix, o pagamento é avulso**: não renova sozinho. Anote a data de vencimento e pague de novo antes dela.

---

## 1. Banco de dados grátis (Neon)
1. Crie uma conta em **neon.tech** e clique em **Create project**. Escolha a região mais próxima, por exemplo **AWS São Paulo (sa-east-1)**, se aparecer.
2. Em **Connection string**, copie o endereço que começa com `postgresql://...`.
3. **Essa string é uma senha.** Cole ela **somente** no painel da Square Cloud (passo 5). Não coloque no chat, no Discord, no GitHub nem em arquivos do projeto.

As tabelas são criadas sozinhas na primeira vez que o servidor liga.

## 2. Conta e plano na Square Cloud
1. Crie a conta em **squarecloud.app** e entre no **Dashboard**.
2. Vá em **Planos/Upgrade**, escolha **Standard** e pague com **Pix**.
   - O Hobby (R$ 12,49) é mais barato, mas tem pouca RAM e não permite domínio próprio. O Standard cabe no seu orçamento de R$ 50–100.

## 3. O pacote do jogo
**Opção A, pronta:** use o arquivo **`aethra-squarecloud.zip`** que eu te enviei.

**Opção B, gerar de novo** (depois de alterar o jogo):
```bash
bash tools/pacote-squarecloud.sh      # cria aethra-squarecloud.zip na pasta do projeto
```

O zip já vem com tudo que a Square Cloud precisa na **raiz**:

| Arquivo | Para quê |
|---|---|
| `squarecloud.app` | configuração: arquivo principal `server/server.js`, 1024 MB de RAM, subdomínio, reinício automático |
| `package.json` | dependências do servidor (`ws`, `pg` e `@anthropic-ai/sdk`); a Square Cloud instala sozinha |
| `index.html`, `style.css`, `js/`, `assets/` | o jogo (o servidor entrega esses arquivos) |
| `server/` | o servidor (sem `node_modules` e sem dados locais) |

**Subdomínio:** o pacote pede `aethra-cronicas`, que vira `https://aethra-cronicas.squareweb.app`. Se esse nome já estiver em uso, ou se você quiser outro:
1. abra `squarecloud.app` e troque a linha `SUBDOMAIN=aethra-cronicas`, usando só letras minúsculas, números e hífen;
2. gere o zip de novo (opção B).

Se montar o zip na mão, compacte o **conteúdo** da pasta, não a pasta. O `squarecloud.app` precisa estar na raiz do zip.

## 4. Enviar
1. No Dashboard, clique em **Add New / Nova aplicação → Upload**.
2. Selecione `aethra-squarecloud.zip`.
3. Na primeira vez, a instalação das dependências leva cerca de 1 minuto. O site pode levar **até 60 s** para responder no primeiro acesso.

## 5. Variáveis de ambiente (no painel, nunca em arquivo)
Abra a aplicação, vá em **Settings → Environment variables (Variáveis de ambiente)** e crie estas variáveis:

| Nome | Valor |
|---|---|
| `DATABASE_URL` | a connection string do Neon (passo 1) |
| `TRUST_PROXY` | `1` |

Salve e clique em **Restart**. A Square Cloud define `PORT` sozinha, e o servidor já lê essa variável.

**Opcional — IA do Pincel dos Sonhos (4.1):** para a moderação e a interpretação dos desenhos, crie também as variáveis abaixo (detalhes e custos em ARMAS-ELEMENTAIS.md):

| Nome | Valor |
|---|---|
| `ANTHROPIC_API_KEY` | a chave gerada em console.anthropic.com. **É uma senha**: só no painel. A Anthropic cobra no cartão, não no Pix |
| `AETHRA_AI_MODEL` | `claude-haiku-5-5` (recomendado, o mais barato) |
| `AETHRA_AI_DAILY` | limite de chamadas por dia, por exemplo `200` |

Sem essas variáveis o Pincel funciona com um intérprete simples e sem moderação de imagem; nesse caso o desenho não é mostrado aos outros jogadores.

## 6. Conferir se está no ar
1. Abra `https://SEU-SUBDOMINIO.squareweb.app/health`. Deve aparecer algo como `{"ok":true,"game":"aethra",...}`.
2. Nos **Logs** da aplicação deve aparecer a linha `Servidor Aethra 4.1 ouvindo na porta 80 ... versão xxxxxxxx · dados: PostgreSQL (DATABASE_URL)`.
   - Se aparecer `dados: arquivo ...`, a variável `DATABASE_URL` não foi lida. Confira o nome, salve e reinicie.
3. Abra `https://SEU-SUBDOMINIO.squareweb.app/`. O jogo carrega e, ao abrir **Conta**, conecta sozinho ao servidor (`wss://`).
4. Crie uma conta, crie um personagem e entre no mundo. Abra o mesmo link em outro aparelho e confira se os dois jogadores se veem.

## 7. Conferir o IP real dos jogadores (limites anti-spam)
Os limites de frequência por IP precisam do IP **real** de cada jogador, e não do IP do proxy da Square Cloud.
1. Abra `https://SEU-SUBDOMINIO.squareweb.app/meuip`.
2. Compare o resultado com o seu IP real, por exemplo o que aparece em "qual é meu ip" no Google.
   - **Se for igual:** está tudo certo.
   - **Se aparecer outro IP** (de proxy, por exemplo `10.x`, `172.x` ou `127.0.0.1`): crie a variável `TRUST_PROXY_HOPS=2` e reinicie. Teste de novo. Se ainda não bater, tente `3`.

## 8. Domínio próprio (opcional, só no Standard ou superior)
1. Na aplicação, vá em **Settings → Custom domain** e digite o domínio, por exemplo `jogar.seudominio.com.br`.
2. No site onde você registrou o domínio (Registro.br, Hostinger etc.), crie:
   - um registro **CNAME** com o nome `jogar`, apontando para `cname.squareweb.app`;
   - o registro **TXT** que o painel mostrar em "DNS Configuration".
3. Aguarde a propagação, que pode levar algumas horas. O jogo conecta sozinho no novo endereço também.

## 9. Atualizar o jogo depois
1. Gere o zip de novo (`bash tools/pacote-squarecloud.sh`).
2. Na aplicação, toque em **Enviar arquivos** e envie o zip novo. Depois toque em **Reiniciar**.
3. Confira nos Logs a linha `dados: PostgreSQL`.

O que acontece com quem está jogando:
- O servidor salva todo mundo antes de desligar.
- O jogo reconecta sozinho por até cerca de 2 minutos, sem precisar logar de novo.
- Aparece um aviso **"Nova versão do jogo disponível — Recarregar agora"**. Clicar recarrega a página com os arquivos novos. Os arquivos nunca se misturam: o navegador confere cada um a cada abertura.

As contas e os personagens ficam no Neon e **não são apagados** quando você atualiza. As variáveis de ambiente continuam salvas no painel.

## Problemas comuns
| Sintoma | O que fazer |
|---|---|
| Site não abre logo após enviar | Espere até 60 s e veja os **Logs**. |
| Log com `Cannot find package 'ws'` | O `package.json` não está na raiz do zip. Use o script ou compacte o conteúdo da pasta. |
| `dados: arquivo ...` no log | Falta `DATABASE_URL` (passo 5). Sem ela, as contas ficam no disco da hospedagem, e não testei se esse disco é preservado entre reenvios. |
| Erro de conexão com Postgres | Confira se a string do Neon está completa, incluindo `?sslmode=require`. Copie de novo no painel do Neon. |
| Aplicação reinicia sozinha / falta memória | Veja o uso de RAM no painel. Se precisar, aumente `MEMORY` no `squarecloud.app` (máximo do plano) e reenvie. |
| App desligou | Provavelmente o plano venceu (o Pix não renova sozinho). Pague de novo e ligue a aplicação. |

## Alternativa grátis
O projeto continua com o `render.yaml` para o **Render (grátis)**, descrito no README. Ele funciona, mas no plano grátis o servidor "dorme" quando fica sem jogadores e demora a acordar. A Square Cloud paga fica sempre ligada.

Fontes: [arquivo de configuração](https://docs.squarecloud.app/en/getting-started/config-file) · [variáveis de ambiente](https://docs.squarecloud.app/en/platform/environment-variables) · [domínio próprio](https://docs.squarecloud.app/en/tutorials/platform/custom-domain) · [planos](https://squarecloud.app/en/pricing) · [Node.js](https://docs.squarecloud.app/en/articles/getting-started-with-nodejs)
