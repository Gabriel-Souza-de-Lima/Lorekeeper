import { resolve } from 'node:path'
import { expect, test } from '@playwright/test'
import { createE2EServer, finishE2EServer } from '../support/e2e-server.ts'
import { seedPhandelver } from '../fixtures/phandelver/seed.ts'

test('FV-R01–05: faixa, recuos e ações seguem a geometria Codex', async ({ page, request }) => {
  const app = createE2EServer(':memory:', resolve('dist'))
  try {
    const { root, ids, control } = await seedPhandelver(app, 'complete')
    const origin = await app.listen({ host: '127.0.0.1', port: 0 })
    await page.goto(origin)
    await page.getByRole('button', { name: 'A Mina Perdida de Phandelver', exact: true }).click()
    const sidebar = page.locator('.sidebar')
    const toggle = sidebar.getByRole('button', { name: 'Navegação', exact: true })
    const brand = sidebar.getByRole('button', { name: 'Lorekeeper', exact: true })
    await toggle.click()
    await expect(sidebar.getByRole('button').first()).toHaveAccessibleName('Navegação')
    const [expander, home] = await Promise.all([toggle.boundingBox(), brand.boundingBox()])
    expect(home!.y).toBeGreaterThanOrEqual(expander!.y + expander!.height)
    expect(Math.abs(expander!.x + expander!.width / 2 - home!.x - home!.width / 2)).toBeLessThanOrEqual(2)
    await page.setViewportSize({ width: 1280, height: 360 })
    await sidebar.getByRole('button', { name: 'Sobre', exact: true }).scrollIntoViewIfNeeded()
    expect(await sidebar.evaluate((node) => node.scrollTop)).toBeGreaterThan(0)
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    const resize = async (width: number) => {
      await page.setViewportSize({ width, height: 800 })
      await expect(toggle).toHaveAttribute('aria-expanded', String(width > 700))
    }
    const visit = async (name: string) => {
      const mobile = page.viewportSize()!.width <= 700
      if (mobile) {
        await expect(toggle).toHaveAttribute('aria-expanded', 'false')
        await toggle.click()
        await expect(toggle).toHaveAttribute('aria-expanded', 'true')
      }
      await sidebar.getByRole('button', { name, exact: true }).click()
      if (mobile) await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    }
    for (const width of [320, 390, 768, 1280, 1920]) {
      await resize(width)
      for (const name of ['Pendências', 'Missões', 'Personagens', 'Wiki da campanha']) {
        await visit(name)
        if (name === 'Missões') await page.getByRole('button', { name: 'Encerradas 10' }).click()
        const rows = page.locator('main .overview-records')
        await expect(rows.getByRole('listitem').first()).toBeVisible()
        await expect(rows.locator('.campaign-card-title').first()).toHaveCSS('font-size', width <= 700 ? '17px' : '18px')
        await expect(rows.locator('.record-copy > small').first()).toHaveCSS('color', 'oklch(0.835 0.043 85)')
        const geometry = await rows.evaluate((list) => {
          const panel = list.closest('.panel')!.getBoundingClientRect()
          return Array.from(list.children, (row) => {
            const record = row.getBoundingClientRect()
            const title = row.querySelector('.campaign-card-title')!.getBoundingClientRect()
            return { left: title.left - panel.left, right: panel.right - record.right, divider: record.left - panel.left }
          })
        })
        const expected = width <= 700 ? 15 : 19
        for (const row of geometry) {
          expect(Math.abs(row.left - expected)).toBeLessThanOrEqual(2)
          expect(Math.abs(row.right - expected)).toBeLessThanOrEqual(2)
          expect(Math.abs(row.divider - expected)).toBeLessThanOrEqual(2)
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      }
      await visit('Sessões')
      const row = page.getByRole('region', { name: 'Sessões', exact: true }).getByRole('listitem').first()
      await expect(row.getByRole('button', { name: /^Excluir sessão/ })).toBeVisible()
      const action = await row.evaluate((item) => {
        const footer = item.querySelector('.session-card-actions')!
        const box = footer.getBoundingClientRect()
        const button = footer.querySelector('button')!.getBoundingClientRect()
        const main = item.querySelector('button')!.getBoundingClientRect()
        const divider = item.nextElementSibling!
        return { top: button.top - box.top, bottom: item.getBoundingClientRect().bottom - button.bottom,
          left: button.left - main.left, color: getComputedStyle(footer).borderTopColor,
          nextColor: getComputedStyle(divider).borderTopColor }
      })
      expect(action.top).toBeGreaterThanOrEqual(9)
      expect(Math.abs(action.top - action.bottom)).toBeLessThanOrEqual(2)
      expect(Math.abs(action.left)).toBeLessThanOrEqual(2)
      expect(action.color).toBe(action.nextColor)
    }
    await request.patch(origin + root + '/sessions/' + ids('s1') + '/trash', { data: { trashed: true } })
    await page.getByRole('button', { name: 'Lixeira de sessões' }).click()
    await expect(page.locator('.panel.overview-records')).toHaveCSS('padding-left', '18px')
    await visit('Busca')
    await page.getByLabel('Termos de busca').fill('Gundren')
    await page.getByRole('button', { name: 'Buscar', exact: true }).click()
    await expect(page.locator('.panel.overview-records')).toHaveCSS('padding-left', '18px')

    await brand.click()
    await page.getByRole('button', { name: 'Campanha de controle vazia', exact: true }).click()
    await visit('Sessões')
    await expect(page.getByText('Nenhuma sessão registrada')).toBeVisible()
    const sessionPath = origin + control + '/sessions'
    const { id, ...fields } = await (await request.post(sessionPath, { data: { date: '2026-12-02' } })).json()
    const title = 'Título fictício extenso para verificar a quebra de linha no catálogo de sessões'
    expect((await request.put(sessionPath + '/' + id, { data: { ...fields, title } })).ok()).toBe(true)
    await resize(320)
    await brand.click()
    await page.getByRole('button', { name: 'Campanha de controle vazia', exact: true }).click()
    await visit('Sessões')
    const longRow = page.getByRole('listitem').filter({ has: page.getByRole('button', { name: title, exact: true }) })
    await expect(longRow.getByText('Sem resumo', { exact: true })).toBeVisible()
    await expect(longRow.locator('.session-card-actions')).toHaveCSS('padding-block-end', '12px')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  } finally { await finishE2EServer(app, [page.context()], request) }
})
