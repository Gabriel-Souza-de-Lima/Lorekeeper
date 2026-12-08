import { createHash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test } from '@playwright/test'
import { createE2EServer, finishE2EServer } from '../support/e2e-server.ts'

test('FV-F01–04 e FV-T01–03: contexto, tipografia e controles do acervo em estados representativos', async ({ page, request }) => {
  const app = createE2EServer(':memory:', resolve('dist'))
  try {
    const origin = await app.listen({ host: '127.0.0.1', port: 0 })
    await page.goto(origin)
    await expect(page.getByText('Crie uma campanha para começar seu diário de sessões.')).toBeVisible()
    const campaign = 'A Mina Perdida de Phandelver'
    const create = await request.post(origin + '/api/campaigns', { data: { name: campaign } })
    expect(create.status()).toBe(201)
    const root = origin + '/api/campaigns/' + (await create.json()).id
    const title = 'Elara Vento-de-Tinta'
    const id = randomUUID()
    expect((await request.post(root + '/wiki', { data: { id, title, type: 'character', body: '' } })).status()).toBe(201)
    await page.goto(origin)
    const sidebar = page.locator('.sidebar')
    const toggle = sidebar.getByRole('button', { name: 'Navegação', exact: true })
    const visit = async (name: string, width: number) => {
      if (width <= 700) {
        await expect(toggle).toHaveAttribute('aria-expanded', 'false')
        await toggle.click()
      }
      await sidebar.getByRole('button', { name, exact: true }).click()
      if (width <= 700) await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    }
    const referencePath = process.env.PHANDELVER_REFERENCE
    const reference = referencePath ? await page.context().newPage() : null
    if (reference && referencePath) {
      const file = readFileSync(referencePath)
      expect(createHash('sha256').update(file).digest('hex')).toBe('6618e8d13feae6d6896ef2ad557de9eefa7b3f2ae0164c9200cb2354c112e18e')
      await reference.route('https://**/*', (route) => route.abort())
      await reference.setContent(file.toString('utf8'))
    } else {
      test.info().annotations.push({ type: 'comparação direta não executada', description: 'PHANDELVER_REFERENCE ausente' })
    }
    await expect(page.locator('main article')).toHaveCount(1)
    await page.getByRole('button', { name: campaign, exact: true }).click()
    const createSession = page.getByRole('button', { name: 'Nova sessão', exact: true })
    await expect(createSession).toHaveCSS('border-top-left-radius', '8px')
    if (reference) {
      await expect(reference.getByRole('button', { name: 'Nova sessão', exact: true })).toHaveCSS('border-top-left-radius', '8px')
    }
    await visit('Favoritos', 1280)
    await expect(page.getByText('Nenhum favorito encontrado.', { exact: true })).toBeVisible()
    expect((await request.put(root + '/favorites/' + id, { data: { favorite: true } })).status()).toBe(204)
    for (const width of [320, 390, 699, 700, 701, 768, 899, 900, 901, 1280, 1920, 2560]) {
      await page.setViewportSize({ width, height: 900 })
      await expect(toggle).toHaveAttribute('aria-expanded', String(width > 700))
      if (reference) await reference.setViewportSize({ width, height: 900 })
      for (const [name, route] of [['Campanhas', 'home'], ['Favoritos', 'favorites']]) {
        await visit(name, width)
        const context = page.getByText('Acervo / ' + name, { exact: true })
        const heading = page.getByRole('heading', { level: 1, name, exact: true })
        await expect(context).toBeVisible()
        await expect(heading).toBeFocused()
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
        if (name === 'Campanhas') {
          await expect(page.getByRole('button', { name: 'Nova campanha', exact: true })).toHaveCSS('border-top-left-radius', '8px')
          await expect(page.getByRole('link', { name: 'Exportar acervo' })).toHaveCSS('border-top-left-radius', '8px')
          await expect(page.getByRole('button', { name: 'Arquivadas', exact: true })).toHaveCSS('border-top-left-radius', '0px')
        } else {
          await expect(page.getByRole('button', { name: title, exact: true })).toBeVisible()
          await expect(page.getByLabel('Filtrar favoritos')).toHaveCSS('border-top-left-radius', '8px')
        }
        const record = page.getByRole('button', { name: name === 'Campanhas' ? campaign : title, exact: true })
        const recordTitle = record.locator('.campaign-card-title')
        const metadata = record.locator(name === 'Campanhas' ? '.campaign-card-meta' : 'small')
        await expect(recordTitle).toHaveCSS('font-size', width <= 700 ? '17px' : '18px')
        await expect(recordTitle).toHaveCSS('line-height', width <= 700 ? '22.1px' : '23.4px')
        if (name === 'Campanhas') {
          await expect(metadata).toHaveCSS('font-size', '11.6667px')
          await expect(metadata).toHaveCSS('line-height', '17.5px')
          await expect(metadata).toHaveCSS('font-weight', '400')
        } else {
          await expect(metadata).toHaveCSS('color', 'oklch(0.835 0.043 85)')
        }
        if (reference) {
          await reference.locator('#nav .navitem[data-go="' + route + '"]').evaluate((button: HTMLButtonElement) => button.click())
          const modelRecord = reference.locator('.record-main').filter({
            has: reference.getByText(name === 'Campanhas' ? campaign : title, { exact: true }),
          }).first()
          for (const [target, model, properties] of [
            [recordTitle, modelRecord.locator('strong'), ['font-size', 'line-height']],
            [metadata, modelRecord.locator('small'), name === 'Campanhas' ? ['font-size', 'line-height', 'font-family', 'font-weight'] : ['color']],
          ] as const) {
            for (const property of properties) {
              const value = await model.evaluate((el, key) => getComputedStyle(el).getPropertyValue(key), property)
              await expect(target).toHaveCSS(property, value)
            }
          }
          const gap = async (ctx: typeof context, h: typeof heading) => {
            const [a, b] = await Promise.all([ctx.boundingBox(), h.boundingBox()])
            return b!.y - a!.y - a!.height
          }
          expect(Math.abs(await gap(context, heading) - await gap(reference.locator('.workspace > .context'), reference.locator('.head h1'))), name + ' · ' + width + 'px').toBeLessThanOrEqual(2)
          const original = await reference.locator('.head h1').evaluate((el) => {
            const style = getComputedStyle(el)
            return { fontSize: style.fontSize, lineHeight: style.lineHeight }
          })
          await expect(heading).toHaveCSS('font-size', original.fontSize)
          await expect(heading).toHaveCSS('line-height', original.lineHeight)
        }
      }
    }
    const long = 'Campanha isolada com um título extenso para verificar a quebra responsiva'
    expect((await request.post(origin + '/api/campaigns', { data: { name: long } })).status()).toBe(201)
    await page.setViewportSize({ width: 320, height: 800 })
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await visit('Campanhas', 320)
    await expect(page.locator('main article')).toHaveCount(2)
    await expect(page.getByRole('button', { name: long, exact: true })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  } finally { await finishE2EServer(app, [page.context()], request) }
})
