const { chromium } = require('playwright');
const SP = process.argv[2]; // pasta onde as capturas são gravadas
const SITE = 'http://localhost:4173';
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA') + ' ' + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1000, height: 640 }, deviceScaleFactor: 2, locale: 'pt-BR' });
  const p = await ctx.newPage();
  const erros = [];
  p.on('pageerror', (e) => erros.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  const shot = (n) => p.screenshot({ path: `${SP}/e2e/${n}.png` });

  await p.goto(SITE + '/'); await p.waitForURL('**/consulta');
  ok(await p.getByRole('heading', { name: 'Acompanhe seu conserto' }).isVisible(), 'home redireciona para a consulta pública');
  await shot('01-consulta');

  await p.goto(SITE + '/consertos/1'); await p.waitForURL('**/login');
  ok(true, 'RN03: rota da loja sem login redireciona para /login');

  await p.getByLabel('E-mail').fill('dono@celltech.local');
  await p.getByLabel('Senha').fill('errada-123');
  await p.getByRole('button', { name: 'Entrar' }).click();
  await p.getByRole('alert').waitFor();
  ok((await p.getByRole('alert').innerText()).includes('incorretos'), 'senha errada mostra mensagem');
  await shot('02-login-erro');
  await p.getByLabel('Senha').fill('Senha-Demo-123');
  await p.getByRole('button', { name: 'Entrar' }).click();
  await p.waitForURL('**/painel');
  await p.getByText('Nenhum conserto encontrado.').waitFor();
  await shot('03-painel-vazio');

  const dados = [
    ['Maria Souza', '83999990000', 'Samsung', 'Galaxy A15', 'Tela quebrada após queda'],
    ['João Pereira', '83988887777', 'Motorola', 'Moto G54', 'Não carrega a bateria'],
    ['Ana Lima', '11977776666', 'Apple', 'iPhone 11', 'Câmera traseira com manchas'],
  ];
  const codigos = [];
  for (let i = 0; i < dados.length; i++) {
    await p.getByRole('link', { name: 'Novo conserto' }).click();
    await p.waitForURL('**/consertos/novo');
    const [nome, tel, marca, modelo, defeito] = dados[i];
    await p.getByLabel('Nome do cliente').fill(nome);
    await p.getByLabel('Telefone (WhatsApp)').fill(tel);
    await p.getByLabel('Marca').fill(marca);
    await p.getByLabel('Modelo').fill(modelo);
    await p.getByLabel('Defeito relatado').fill(defeito);
    if (i === 0) {
      ok((await p.getByLabel('Telefone (WhatsApp)').inputValue()) === '(83) 99999-0000', 'máscara de telefone aplicada');
      await shot('04-novo-conserto');
    }
    await p.getByRole('button', { name: 'Cadastrar' }).click();
    await p.waitForURL(/\/consertos\/\d+$/);
    const codigo = (await p.locator('h1').innerText()).trim();
    codigos.push(codigo);
    ok(/^[A-HJKMNP-Z2-9]{8}$/.test(codigo), `conserto ${i + 1} cadastrado com código ${codigo}`);
    if (i === 0) await shot('05-detalhe-recebido');
    if (i < dados.length - 1) await p.getByRole('link', { name: '← Voltar' }).click();
  }
  // primeiro conserto: Recebido -> Em análise -> Pronto
  await p.goto(SITE + '/painel');
  await p.getByText(codigos[0]).click();
  await p.waitForURL(/\/consertos\/\d+$/);
  await p.getByLabel('Novo status').selectOption('Em análise');
  await p.getByRole('button', { name: 'Atualizar' }).click();
  await p.getByRole('button', { name: 'Atualizar' }).waitFor();
  await p.getByLabel('Novo status').selectOption('Pronto');
  await p.getByRole('button', { name: 'Atualizar' }).click();
  const wa = p.getByRole('link', { name: 'Avisar cliente no WhatsApp' });
  await wa.waitFor();
  const href = await wa.getAttribute('href');
  ok(href.startsWith('https://wa.me/5583999990000?text='), 'RN06: botão de WhatsApp com telefone e mensagem');
  ok(decodeURIComponent(href).includes(codigos[0]) && decodeURIComponent(href).includes('Maria'), 'mensagem traz o nome e o código');
  await shot('06-detalhe-pronto-whatsapp');
  // segundo: Em conserto
  await p.goto(SITE + '/painel');
  await p.getByText(codigos[1]).click();
  await p.getByLabel('Novo status').selectOption('Em conserto');
  await p.getByRole('button', { name: 'Atualizar' }).click();
  await p.getByRole('button', { name: 'Atualizar' }).waitFor();

  await p.goto(SITE + '/painel');
  await p.getByText(codigos[2]).waitFor();
  await shot('07-painel-lista');
  await p.getByLabel('Buscar').fill('maria');
  await p.getByText(codigos[1]).waitFor({ state: 'detached' });
  ok((await p.locator('.lista li').count()) === 1, 'busca por nome filtra a lista');
  await p.getByLabel('Buscar').fill('');
  await p.getByLabel('Filtrar por status').selectOption('Em conserto');
  await p.getByText(codigos[0]).waitFor({ state: 'detached' });
  ok((await p.locator('.lista li').count()) === 1, 'filtro por status funciona');
  await shot('08-painel-filtro');

  // Entregue bloqueia novas trocas (RN05)
  await p.goto(SITE + '/painel');
  await p.getByText(codigos[0]).click();
  await p.getByLabel('Novo status').selectOption('Entregue');
  await p.getByRole('button', { name: 'Atualizar' }).click();
  await p.getByText('Conserto entregue: o status não pode mais ser alterado.').waitFor();
  ok(true, 'RN05: conserto Entregue não permite nova troca na tela');
  await shot('09-detalhe-entregue');

  await p.getByRole('button', { name: 'Sair' }).click();
  await p.waitForURL('**/login');
  ok(true, 'sair volta ao login');

  // consulta pública pelo código, sem login
  await p.goto(SITE + '/consulta');
  await p.getByLabel('Código do conserto').fill(codigos[1].toLowerCase());
  await p.getByRole('button', { name: 'Consultar' }).click();
  await p.getByText('Motorola Moto G54').waitFor();
  const texto = await p.locator('main').innerText();
  ok(!/João|8888|Não carrega/.test(texto), 'RN07: consulta pública não mostra nome, telefone nem defeito');
  ok(texto.includes('Em conserto'), 'consulta mostra o status atual');
  await shot('10-consulta-resultado');
  await p.reload();
  await p.getByText('Motorola Moto G54').waitFor();
  ok(true, 'link direto /consulta/CODIGO funciona após recarregar');
  await p.goto(SITE + '/consulta/ZZZZZZZZ');
  await p.getByRole('alert').waitFor();
  ok((await p.getByRole('alert').innerText()).includes('Código não encontrado'), 'código inexistente mostra mensagem');
  await shot('11-consulta-erro');

  const m = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, locale: 'pt-BR' });
  const mp = await m.newPage();
  await mp.goto(`${SITE}/consulta/${codigos[0]}`);
  await mp.getByText('Samsung Galaxy A15').waitFor();
  await mp.screenshot({ path: `${SP}/e2e/12-consulta-celular.png` });
  ok(await mp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'celular: sem rolagem horizontal');

  const reais = erros.filter((e) => !/status of (401|404)/.test(e)); ok(reais.length === 0, 'sem erros inesperados no console (401 e 404 provocados de propósito são ignorados)' + (reais.length ? ': ' + reais.join(' | ') : ''));
  console.log('CODIGOS', codigos.join(','));
  await b.close();
})();
