import { isAbsolute } from 'node:path'
import { createVerifiedBackup, restoreAcervo } from './maintenance.ts'
import { lockSelectedDatabase } from './release-maintenance.ts'

try {
  const [command, database, path, ...extra] = process.argv.slice(2)
  if (!['backup', 'restore'].includes(command) || !database || !path ||
      !isAbsolute(database) || !isAbsolute(path) || extra.length || database === path) {
    throw new Error('Operação ou caminho inválido.')
  }
  let value = ''
  for await (const chunk of process.stdin) {
    value += String(chunk)
    if (value.length > 64) throw new Error('Chave de recuperação inválida.')
  }
  if (!/^[A-Za-z0-9+/]{43}=$/.test(value)) throw new Error('Chave de recuperação inválida.')
  const key = Buffer.from(value, 'base64')
  try {
    if (command === 'backup') {
      await createVerifiedBackup(database, path, key)
      console.log('Backup criado e verificado.')
    } else {
      const data = process.env.LOREKEEPER_INSTALL_DATA
      if (!data) throw new Error('Instalação ativa não identificada.')
      const unlock = await lockSelectedDatabase(data, database)
      try {
        const previous = await restoreAcervo(path, database, key)
        console.log(previous ? 'Acervo restaurado. A versão anterior foi preservada em ' + previous : 'Acervo restaurado.')
      } finally {
        unlock()
      }
    }
  } finally {
    key.fill(0)
  }
} catch (error) {
  const message = error instanceof Error ? error.message : ''
  console.error(message.includes('unable to authenticate data')
    ? 'A cópia não pôde ser autenticada. Confira a chave correspondente e o arquivo de backup.'
    : message || 'Não foi possível concluir a operação.')
  process.exitCode = 1
}
