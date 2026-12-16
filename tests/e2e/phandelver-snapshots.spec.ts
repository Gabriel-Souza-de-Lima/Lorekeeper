import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { mock } from 'node:test'
import { expect, test, type Page } from '@playwright/test'
import { createE2EServer, finishE2EServer } from '../support/e2e-server.ts'
import { seedPhandelver } from '../fixtures/phandelver/seed.ts'

const time = new Date('2026-11-28T12:00:00Z')
const desktop = { width: 1280, height: 900 }
const campaign = 'A Mina Perdida de Phandelver'

test.skip(process.env.LOREKEEPER_VISUAL !== '1', 'Snapshots raster exigem o ambiente canônico documentado')
test.describe.configure({ mode: 'parallel' })
test.use({
  viewport: desktop,
  deviceScaleFactor: 1,
  locale: 'pt-BR',
  timezoneId: 'UTC',
  colorScheme: 'dark',
  reducedMotion: 'reduce',
  launchOptions: {
    executablePath: '/usr/bin/chromium',
    args: ['--force-color-profile=srgb', '--font-render-hinting=none'],
    env: {
      ...process.env,
      FONTCONFIG_FILE: resolve('tests/fixtures/phandelver/fonts-visual.conf'),
    },
  },
})

test.beforeAll(async ({ browser }) => {
  expect(process.platform).toBe('linux')
  expect(process.arch).toBe('x64')
  expect(browser.version()).toBe('156.0.8078.79')
  expect(execFileSync('dpkg-query', ['-W', '-f=${Version}', 'fonts-liberation'], { encoding: 'utf8' })).toBe('1:2.1.5-3')
  expect(execFileSync('dpkg-query', ['-W', '-f=${Version}', 'fontconfig'], { encoding: 'utf8' })).toBe('2.15.0-2.3')
})

function controls(page: Page) {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const sidebar = page.locator('.sidebar')
  const nav = (name: string) => sidebar.getByRole('button', { name, exact: true })
  return { button, sidebar, nav }
}

async function capture(page: Page, name: string, toTop = true) {
  await page.evaluate(() => document.fonts.ready)
  await page.mouse.move(0, 0)
  if (toTop) {
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      window.scrollTo(0, 0)
    })
  }
  await expect(page).toHaveScreenshot(name + '.png', {
    animations: 'disabled', caret: 'hide', scale: 'css', maxDiffPixels: 0, threshold: 0.005,
  })
}

const visual = test.extend<{ fixture: Awaited<ReturnType<typeof seedPhandelver>>; variant: 'complete' | 'load' }>({
  variant: ['complete', { option: true }],
  fixture: async ({ page, request, variant }, use) => {
    const app = createE2EServer(':memory:', resolve('dist'))
    try {
      await page.clock.setFixedTime(time)
      mock.timers.enable({ apis: ['Date'], now: time })
      let data
      try {
        data = await seedPhandelver(app, variant)
        if (variant === 'complete') {
          expect((await app.inject({ method: 'PUT', url: data.root + '/favorites/' + data.ids('s8'), payload: { favorite: true } })).statusCode).toBe(204)
        }
      } finally { mock.timers.reset() }
      await page.goto(await app.listen({ host: '127.0.0.1', port: 0 }))
      await expect(controls(page).button(variant === 'load' ? campaign + ' — carga' : campaign)).toBeVisible()
      await use(data)
    } finally { await finishE2EServer(app, [page.context()], request) }
  },
})

visual('acervo, navegação e visão geral responsiva', async ({ page, fixture }) => {
  expect(fixture.complete.notas).toBeGreaterThan(0)
  const { button, nav } = controls(page)
  await capture(page, 'acervo-desktop')
  await button(campaign).click()
  await expect(button('Pendências abertas 8')).toBeVisible()
  await capture(page, 'visao-geral-desktop')
  const toggle = nav('Navegação')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await capture(page, 'lateral-recolhida-desktop')
  await toggle.click()
  for (const width of [768, 700, 701, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(toggle).toHaveAttribute('aria-expanded', String(width > 700))
    await capture(page, 'visao-geral-' + width)
  }
  await toggle.click()
  await expect(nav('Sobre')).toBeVisible()
  await capture(page, 'menu-expandido-390')
})

visual('sessões, editor, lixeira e estado vazio', async ({ page, fixture, request }) => {
  const { button, nav } = controls(page)
  const trashPath = fixture.root + '/sessions/' + fixture.ids('s1') + '/trash'
  expect((await request.patch(new URL(trashPath, page.url()).href, { data: { trashed: true } })).ok()).toBe(true)
  await button(campaign).click()
  await nav('Sessões').click()
  const sessions = page.getByRole('region', { name: 'Sessões', exact: true })
  await expect(sessions.getByRole('listitem')).toHaveCount(7)
  await capture(page, 'sessoes')
  await sessions.getByRole('listitem').first().getByRole('button').first().click()
  await expect(page.getByLabel('Anotações', { exact: true })).toBeVisible()
  await capture(page, 'editor')
  await nav('Sessões').click()
  await button('Lixeira de sessões').click()
  await expect(page.getByRole('button', { name: /^Restaurar sessão/ })).toHaveCount(1)
  await capture(page, 'lixeira')
  await nav('Lorekeeper').click()
  await button('Campanha de controle vazia').click()
  await expect(button('Sessões ativas 0')).toBeVisible()
  await capture(page, 'campanha-vazia')
  expect(fixture.control).toBeTruthy()
})

visual('busca, favoritos, notas e wiki', async ({ page, fixture }) => {
  expect(fixture.complete.notas).toBeGreaterThan(0)
  const { button, nav } = controls(page)
  await nav('Busca').click()
  await page.getByLabel('Termos de busca').fill('Gundren')
  await button('Buscar').click()
  await expect(page.locator('main mark').first()).toBeVisible()
  await capture(page, 'busca')
  await nav('Favoritos').click()
  await expect(page.locator('main .overview-record')).toHaveCount(1)
  await capture(page, 'favoritos')
  await nav('Anotações rápidas').click()
  await expect(page.getByRole('heading', { name: 'Caixa de entrada' })).toBeVisible()
  await capture(page, 'anotacoes-rapidas')
  await nav('Lorekeeper').click()
  await button(campaign).click()
  await nav('Anotações da campanha').click()
  await expect(page.getByRole('heading', { name: 'Anotações da campanha', exact: true })).toBeVisible()
  await capture(page, 'anotacoes-encaminhadas')
  await nav('Personagens').click()
  await expect(button('Elara Vento-de-Tinta')).toBeVisible()
  await capture(page, 'personagens')
  await button('Elara Vento-de-Tinta').click()
  await expect(page.getByRole('heading', { name: 'Elara Vento-de-Tinta', exact: true })).toBeVisible()
  await capture(page, 'wiki')
})

visual('informações, evidências, perspectivas e anexos', async ({ page, fixture }) => {
  expect(fixture.complete.informacoes).toBeGreaterThan(0)
  const { button, nav } = controls(page)
  await button(campaign).click()
  await nav('Informações').click()
  const row = page.getByRole('region', { name: 'Lista de informações' }).getByRole('listitem').first()
  await row.getByRole('button').click()
  const detail = page.getByRole('region', { name: 'Dados confirmados' })
  await expect(detail.getByRole('heading', { name: 'Evidências', exact: true })).toBeVisible()
  await detail.evaluate((el) => el.scrollIntoView({ block: 'start' }))
  await capture(page, 'informacao-e-evidencias', false)
  await button('Consultar conhecimento').click()
  const query = page.getByRole('region', { name: 'Consulta de conhecimento' })
  await query.getByLabel('Consultar por').selectOption({ label: 'Elara Vento-de-Tinta' })
  await expect(query.getByRole('heading', { name: 'O que Elara Vento-de-Tinta sabe' })).toBeVisible()
  await capture(page, 'perspectivas')
  await nav('Visão geral').click()
  await page.getByText('Ver arquivos vinculados', { exact: true }).click()
  const files = page.getByRole('region', { name: 'Anexos', exact: true })
  await expect(files.getByRole('link')).toHaveCount(6)
  await files.evaluate((el) => el.scrollIntoView({ block: 'start' }))
  await capture(page, 'anexos-expandidos', false)
})

visual.describe('carga', () => {
  visual.use({ variant: 'load' })

  visual('missões e pendências com guias, paginação e formulário', async ({ page, fixture }) => {
    expect(fixture.load?.pendenciasAbertas).toBe(28)
    const { button, nav } = controls(page)
    await button(campaign + ' — carga').click()
    await nav('Missões').click()
    await expect(button('Ativas 2')).toHaveAttribute('aria-pressed', 'true')
    await capture(page, 'missoes-ativas')
    await button('Encerradas 10').click()
    await expect(button('Encerradas 10')).toHaveAttribute('aria-pressed', 'true')
    await capture(page, 'missoes-encerradas')
    await nav('Pendências').click()
    await expect(page.getByText('Página 1 de 4')).toBeVisible()
    await capture(page, 'pendencias-abertas')
    await button('Próxima').click()
    await expect(page.getByText('Página 2 de 4')).toBeVisible()
    await capture(page, 'pendencias-pagina-2')
    await button('Fechadas 16').click()
    await expect(button('Fechadas 16')).toHaveAttribute('aria-pressed', 'true')
    await capture(page, 'pendencias-encerradas')
    await button('Nova pendência').click()
    await expect(page.getByRole('form', { name: 'Nova pendência' })).toBeVisible()
    await capture(page, 'nova-pendencia')
  })
})
