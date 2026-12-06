# Orbbi Global | Publicação e SEO
Domínio principal: https://orbbiglobal.com/

## Publicar
1. Faça backup da versão anterior. Na raiz pública do seu hospedador, envie os HTMLs da raiz, a pasta `assets/`, `config.js`, `robots.txt` e `sitemap.xml`, mantendo a estrutura. A pasta `guia/` e este documento são material interno: não é necessário publicá-los.
2. Confira o certificado HTTPS válido para cada host que receber tráfego. Configure redirecionamento permanente de HTTP e de www para o domínio canônico, preservando caminhos e consultas. Para a home, `/` é o endereço canônico. Opcionalmente redirecione apenas requisições externas a `/index.html` para `/`, sem alterar o carregamento interno pelo servidor.
3. Configure seu hospedador para servir `404.html` com status HTTP 404 em URLs inexistentes (não redirecione tudo para a home nem devolva 200 para páginas de erro).
4. Troque o webhook de exemplo em `config.js` pelo endereço HTTPS de produção e configure o receptor para permitir CORS da origem `https://orbbiglobal.com`. O formulário não envia ao endereço de exemplo. Faça um teste com dados fictícios e verifique o recebimento no receptor. Não coloque senhas ou tokens privados no JavaScript público.

## Verificar após publicar
- Abra `https://orbbiglobal.com/`, `https://orbbiglobal.com/sitemap.xml`, `https://orbbiglobal.com/robots.txt` e `https://orbbiglobal.com/assets/orbbi-global-social.jpg`. Todos devem responder com HTTP 200 e sem autenticação, inclusive para rastreadores permitidos. O XML tem 44 URLs canônicas; a página 404, o guia interno e URLs com parâmetros não fazem parte do mapa.
- No Google Search Console e no Bing Webmaster Tools, verifique o domínio, envie `sitemap.xml` e inspecione a home e as páginas Empresas, Marcas e Talentos. Use a inspeção de URL para confirmar o rastreamento e a canônica selecionada. Não espere indexação imediata.
- Teste um compartilhamento da home e de uma página interna. A imagem de 1200 × 630 está configurada em Open Graph e nos metadados de cartão, mas apps podem manter a versão anterior em cache.
- Veja se o CDN ou firewall permite Googlebot, Bingbot e OAI-SearchBot devidamente verificados. O `robots.txt` não revoga bloqueios da hospedagem.

## Manter
- Ao criar uma página, defina título e descrição próprios, uma H1 clara, URL canônica e caminho de navegação quando cabível. Acrescente ao mapa XML só páginas públicas canônicas; vincule cada página relevante a partir de outra página HTML. Use redirecionamento 301 ao trocar URLs em produção.
- Para aparecer em buscas com IA, priorize conteúdo que explique para quem é o serviço, entregáveis, escopo, como funciona a remuneração e exemplos com contexto. Publique casos reais somente quando verificáveis e autorizados. Identifique exemplos hipotéticos como ilustrativos.
- O código usa HTML estático, dados estruturados coerentes com o site e acesso para OAI-SearchBot. Dados estruturados e sitemap ajudam a descrever e descobrir páginas, mas não garantem indexação, ranking nem citações. Não foi adicionado `llms.txt` como requisito de SEO: o Google não o usa para busca.
- Referências: [Google: busca com IA](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide), [Google: sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [OpenAI: rastreadores](https://developers.openai.com/api/docs/bots).
