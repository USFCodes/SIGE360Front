# SIGE360

## Desenvolvimento

Instale as dependências do frontend e da API e inicie cada servidor:

```bash
npm install
npm run dev
```

```bash
cd BackendSIGE360
npm install
npm run dev
```

O Next.js é exportado como ficheiros estáticos. Em produção, o Express serve a pasta `dist` e a API no mesmo domínio.

## Build e cPanel

Gere o frontend estático a partir da raiz do projeto:

```bash
npm ci
npm run build
```

O build gera `dist` na raiz. No cPanel, configure a aplicação Node.js para apontar para `BackendSIGE360`, use Node.js 24 e execute `npm install` seguido de `npm start`. A pasta `dist` deve permanecer ao lado de `BackendSIGE360`; se ficar noutro local, defina `FRONTEND_DIST_DIR` com o caminho relativo à pasta da aplicação.

Configure também as variáveis do backend (`NODE_ENV=production`, `BD_HOST`, `BD_PORT`, `BD_USER`, `BD_PASS`, `BD_NAME`, `OWNER_LOGIN`, `OWNER_PASS`, `FRONTEND_URL`) no cPanel. `FRONTEND_URL` deve ser a origem do domínio principal e é usada pelo backend para identificar subdomínios e definir o domínio do cookie de sessão. `PORT` é fornecida pelo cPanel; `BEND_PORT` continua aceite para desenvolvimento. O DNS e os subdomínios das escolas devem apontar para a mesma aplicação Node.

O Express resolve o subdomínio a partir do cabeçalho `Host` e disponibiliza essa resolução em `/api/v1/tenant`. O frontend usa esse endpoint para escolher o portal da escola. O Express serve os ficheiros estáticos, encaminha os pedidos `/api/v1` e `/uploads`, redireciona as rotas legadas de autenticação e protege o acesso direto às rotas `/dashboard` sem cookie de sessão. Os pedidos de API do frontend publicado usam o mesmo domínio, inclusive nos subdomínios.

`NEXT_PUBLIC_API_URL` é opcional para a exportação de produção: sem um endereço externo configurado, o frontend usa o mesmo domínio do Express, preservando o subdomínio que o backend usa para identificar a escola. Um valor de loopback, como `http://localhost:5000`, é usado apenas no desenvolvimento e ignorado no build de produção. Para esta instalação, deixe a variável vazia/ausente; só use uma origem externa se o backend também preservar o contexto do subdomínio. Nunca publique um build que aponte para `localhost`.
