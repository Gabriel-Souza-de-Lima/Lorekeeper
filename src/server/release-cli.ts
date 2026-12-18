import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { activateRelease, verifyRelease } from './release-maintenance.ts'

try {
  const root = process.cwd()
  const [data] = process.argv.slice(2)
  if (!data) throw new Error('Caminho de armazenamento ausente.')
  const release = JSON.parse(await readFile(resolve(root, 'release.json'), 'utf8'))
  await verifyRelease(root, release)
  await activateRelease(data, release)
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Não foi possível preparar a versão.')
  process.exitCode = 1
}
