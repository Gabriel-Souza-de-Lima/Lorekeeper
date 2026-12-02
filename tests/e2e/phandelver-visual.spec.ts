import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { createE2EServer, finishE2EServer } from '../support/e2e-server.ts'
import { seedPhandelver } from '../fixtures/phandelver/seed.ts'

async function overviewBounds(page: Page, model: boolean, mobile: boolean) {
  const selectors = {
    workspace: '.workspace',
    context: model ? '.workspace > .context' : '.workspace-context',
    heading: model ? '.head h1' : '.campaign-overview-header h1',
    metadata: model ? '.head p' : '.campaign-summary',
    create: model ? '.head .primary' : '.campaign-overview-header .primary',
    metrics: model ? '.metrics' : '.campaign-metrics',
    recent: model ? '.stack > .panel:first-child' : '[aria-label="Sessões recentes"]',
    missions: model ? '.subgrid > .panel:first-child' : '[aria-label="Missões abertas"]',
    pending: model ? '.subgrid > .panel:nth-child(2)' : '[aria-label="Pendências abertas"]',
    people: model ? '.stack > .panel:nth-child(3)' : '[aria-label="Personagens em destaque"]',
    files: model ? '.panel:has(#files)' : '[aria-label="Anexos"]',
    ...(mobile ? {
      bar: model ? '.mobilebar' : '.sidebar',
      brand: model ? '.mobilebar .brand' : '.sidebar-header .brand',
      toggle: model ? '#mobileToggle' : '.sidebar-header .navigation-toggle',
    } : {}),
  }
  return page.evaluate((regions) => Object.fromEntries(Object.entries(regions).map(([region, selector]) => {
    const { x, y, width, height } = document.querySelector(selector)!.getBoundingClientRect()
    return [region, { x: x + scrollX, y: y + scrollY, width, height }]
  })), selectors)
}

async function compareOverview(page: Page, reference: Page, width: number) {
  const mobile = width <= 700
  await reference.setViewportSize({ width, height: 900 })
  const [actual, model] = await Promise.all([overviewBounds(page, false, mobile), overviewBounds(reference, true, mobile)])
  const close = (measured: number, expected: number, field: string) => {
    expect(Math.abs(measured - expected), `${width}px · ${field}`).toBeLessThanOrEqual(2)
  }
  const bottom = (rect: { y: number; height: number }) => rect.y + rect.height
  const gap = (region: string, previous: string) => close(
    actual[region].y - bottom(actual[previous]),
    model[region].y - bottom(model[previous]),
    `${previous} → ${region}`,
  )
  for (const name of Object.keys(actual)) {
    close(actual[name].x, model[name].x, `${name} x`)
  }
  for (const name of ['workspace', 'context', 'create', 'metrics', 'recent', 'missions', 'pending', 'people', 'files']) {
    close(actual[name].width, model[name].width, `${name} largura`)
  }
  for (const name of ['heading', 'create', 'metrics', 'recent']) {
    close(actual[name].height, model[name].height, `${name} altura`)
  }
  for (const name of ['workspace', 'context', ...(mobile ? ['bar', 'brand', 'toggle'] : [])]) {
    close(actual[name].y, model[name].y, `${name} y`)
  }
  if (mobile) {
    for (const name of ['bar', 'brand', 'toggle']) {
      close(actual[name].width, model[name].width, `${name} largura`)
      close(actual[name].height, model[name].height, `${name} altura`)
    }
    gap('create', 'metadata')
  }

  // O rótulo exclusivo do protótipo e os metadados reais podem ocupar linhas diferentes.
  gap('heading', 'context')
  gap('metadata', 'heading')
  gap('metrics', 'create')
  gap('recent', 'metrics')
  gap('missions', 'recent')
  gap('files', 'people')
  if (width <= 900) {
    gap('pending', 'missions')
    gap('people', 'pending')
  } else {
    close(actual.pending.y, model.pending.y + actual.missions.y - model.missions.y, 'missões e pendências na mesma linha')
    gap('people', 'pending')
  }
}

test('FV-01–04/06: geometria e tokens do Phandelver V2 na matriz responsiva', async ({ page, request }) => {
  const app = createE2EServer(':memory:', resolve('dist'))
  try {
    await seedPhandelver(app, 'complete')
    const origin = await app.listen({ host: '127.0.0.1', port: 0 })
    await page.goto(origin)
    await page.getByRole('button', { name: 'A Mina Perdida de Phandelver', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Pendências abertas 8' })).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const referencePath = process.env.PHANDELVER_REFERENCE
    const reference = referencePath ? await page.context().newPage() : null
    if (!referencePath) {
      test.info().annotations.push({ type: 'comparação direta não executada', description: 'PHANDELVER_REFERENCE ausente' })
      console.info('FV-M04: HTML original ausente. Somente as verificações locais de estilo e estrutura serão executadas.')
    }
    if (reference && referencePath) {
      const source = readFileSync(referencePath)
      expect(createHash('sha256').update(source).digest('hex')).toBe('6618e8d13feae6d6896ef2ad557de9eefa7b3f2ae0164c9200cb2354c112e18e')
      await reference.route('https://**/*', (route) => route.abort())
      await reference.setContent(source.toString('utf8'))
      await reference.evaluate(() => document.fonts.ready)
    }
    for (const width of [320, 390, 699, 700, 701, 768, 899, 900, 901, 1280, 1920, 2560]) {
      await page.setViewportSize({ width, height: 900 })
      if (width <= 700) {
        await expect(page.locator('#sidebar-destinations')).toBeHidden()
        await expect(page.locator('main').getByRole('navigation', { name: /^Campanha / })).toHaveCount(0)
      }
      const metrics = page.getByRole('region', { name: 'Indicadores da campanha' })
      if (width <= 700) {
        const header = (await page.locator('.campaign-overview-header').boundingBox())!
        const strip = (await metrics.boundingBox())!
        expect(Math.abs(strip.y - header.y - header.height - 16)).toBeLessThanOrEqual(2)
      }
      const value = metrics.locator('strong').first()
      await expect(value).toHaveCSS('font-size', width <= 700 ? '27px' : '30px')
      await expect(metrics).toHaveCSS('column-gap', width <= 700 ? '8px' : '10px')
      await expect(metrics.getByRole('button').first()).toHaveCSS('border-radius', '12px')
      const columns = await metrics.evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(' ').length)
      expect(columns).toBe(width <= 900 ? 2 : 4)
      const recent = page.getByRole('region', { name: 'Sessões recentes' })
      await expect(recent).toHaveCSS('padding', width <= 700 ? '14px' : '18px')
      await expect(recent.locator('.record-number').first()).toHaveCSS('min-width', width <= 700 ? '32px' : '39px')
      await expect(recent.locator('.campaign-card-title').first()).toHaveCSS('text-decoration-line', 'none')
      await expect(recent.getByRole('heading')).toHaveCSS('font-size', width <= 700 ? '21px' : '23px')
      const geometry = await page.evaluate(() => {
        const bounds = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
        return { rail: bounds('.sidebar').width, workspace: bounds('.workspace').width,
          pending: bounds('[aria-label="Pendências abertas"]').height, missions: bounds('[aria-label="Missões abertas"]').height,
          scroll: document.documentElement.scrollWidth }
      })
      expect(geometry.scroll).toBe(width)
      expect(geometry.workspace).toBeLessThanOrEqual(1180)
      if (width > 700) expect(geometry.rail).toBeCloseTo(232, 0)
      if (width > 900) expect(Math.abs(geometry.pending - geometry.missions)).toBeLessThanOrEqual(2)
      if (reference) {
        await page.mouse.move(0, 0)
        await compareOverview(page, reference, width)
        for (const [model, actual, property] of [
          ['body', 'body', 'font-size'],
          ['body', 'body', 'background-color'],
          ['.metric', '.campaign-metrics button', 'background-color'],
          ['.metric', '.campaign-metrics button', 'border-color'],
          ['.metric .count', '.campaign-metrics strong', 'color'],
        ]) {
          const original = await reference.locator(model).first().evaluate((element, key) => getComputedStyle(element).getPropertyValue(key), property)
          await expect(page.locator(actual).first()).toHaveCSS(property, original)
        }
      }
    }
    const sidebar = page.locator('.sidebar')
    await sidebar.getByRole('button', { name: 'Navegação', exact: true }).click()
    expect((await sidebar.boundingBox())!.width).toBeCloseTo(68, 0)
    const attachments = page.getByRole('region', { name: 'Anexos' })
    await expect(attachments.getByRole('button', { name: 'Adicionar anexo' })).toBeVisible()
    await expect(attachments.getByText(/6 arquivos vinculados/)).toBeVisible()
    await expect(attachments.getByText(/Último:/)).toBeVisible()
    await page.setViewportSize({ width: 1280, height: 360 })
    await sidebar.getByRole('button', { name: 'Navegação', exact: true }).click()
    const brand = sidebar.getByRole('button', { name: 'Lorekeeper', exact: true })
    const toggle = sidebar.getByRole('button', { name: 'Navegação', exact: true })
    expect(Math.abs((await brand.boundingBox())!.y - (await toggle.boundingBox())!.y)).toBeLessThanOrEqual(2)
    await brand.click()
    await page.getByRole('button', { name: 'Campanha pequena com nome propositalmente extenso para validar a largura', exact: true }).click()
    const about = sidebar.getByRole('button', { name: 'Sobre', exact: true })
    await about.scrollIntoViewIfNeeded()
    expect(await sidebar.evaluate((node) => node.scrollTop)).toBeGreaterThan(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1280)

  } finally { await finishE2EServer(app, [page.context()], request) }
})
