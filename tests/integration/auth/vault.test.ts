// tests/integration/auth/vault.test.ts — **THE VAULT AT THE OS-STORE / PASSPHRASE SEAM** (`D-570`, A4). The OS store is a
// recording double; the passphrase arm is real scrypt + AES-256-GCM over a real 0600 file; `basic_text` is a refusal.
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterAll, describe, expect, it } from 'vitest'

import { createVault, type SafeStorageLike } from '../../../src/main/auth/vault.js'

const scratch: string[] = []
afterAll(() => {
  for (const dir of scratch.splice(0)) {
    try {
      rmSync(dir, { recursive: true, force: true })
    } catch {
      /* best effort */
    }
  }
})
const root = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'auth-vault-'))
  scratch.push(dir)
  return dir
}

const xor = (buffer: Buffer): Buffer => {
  const out = Buffer.alloc(buffer.length)
  for (let index = 0; index < buffer.length; index += 1) out[index] = (buffer[index] as number) ^ 0x5a
  return out
}

const safeDouble = (backend = 'gnome_libsecret'): SafeStorageLike => ({
  isEncryptionAvailable: () => true,
  getSelectedStorageBackend: () => backend,
  isAsyncEncryptionAvailable: async () => true,
  encryptStringAsync: async (plaintext) => xor(Buffer.from(plaintext, 'utf8')),
  decryptStringAsync: async (encrypted) => ({ result: xor(encrypted).toString('utf8'), shouldReEncrypt: false }),
})

describe('auth vault — safeStorage primary, passphrase fallback, basic_text refusal', () => {
  it('V-1 — the OS arm seals/opens/removes over a 0600 file that carries no plaintext', async () => {
    const dir = root()
    const vault = createVault({ userDataDir: dir, safeStorage: safeDouble() })
    expect(await vault.arm()).toBe('safeStorage')
    expect(await vault.seal('refresh:test', 'refresh-token-value')).toBe(true)
    expect(await vault.open('refresh:test')).toBe('refresh-token-value')
    expect(await vault.keys()).toContain('refresh:test')
    const path = join(dir, 'auth', 'vault-safe.json')
    expect(statSync(path).mode & 0o777, 'the vault file is private').toBe(0o600)
    expect(readFileSync(path, 'utf8').includes('refresh-token-value'), 'the file carries ciphertext only').toBe(false)
    expect(await vault.remove('refresh:test')).toBe(true)
    expect(await vault.open('refresh:test')).toBeNull()
  })

  it('V-2 — basic_text is refused; a passphrase is the only fallback, and a wrong passphrase opens nothing', async () => {
    const dir = root()
    const unavailable = createVault({ userDataDir: dir, safeStorage: safeDouble('basic_text') })
    expect(await unavailable.arm(), 'the plaintext keyring is not an arm').toBe('unavailable')
    expect(await unavailable.seal('refresh:test', 'value')).toBe(false)
    expect(await unavailable.open('refresh:test')).toBeNull()

    const writer = createVault({ userDataDir: dir, safeStorage: safeDouble('basic_text'), passphrase: 'correct horse battery' })
    expect(await writer.arm()).toBe('passphrase')
    expect(await writer.seal('refresh:test', 'sealed with the passphrase')).toBe(true)
    expect(await writer.open('refresh:test')).toBe('sealed with the passphrase')
    const path = join(dir, 'auth', 'vault-passphrase.json')
    expect(statSync(path).mode & 0o777).toBe(0o600)
    expect(readFileSync(path, 'utf8').includes('sealed with the passphrase')).toBe(false)

    const wrong = createVault({ userDataDir: dir, safeStorage: safeDouble('basic_text'), passphrase: 'not that one' })
    expect(await wrong.open('refresh:test'), 'the GCM key is the passphrase, so a wrong one opens nothing').toBeNull()
  })

  it('V-4 — forcePassphrase chooses the passphrase arm even where the OS store is available', async () => {
    const dir = root()
    const vault = createVault({ userDataDir: dir, safeStorage: safeDouble(), passphrase: 'correct horse battery', forcePassphrase: true })
    expect(await vault.arm()).toBe('passphrase')
    expect(await vault.seal('refresh:test', 'value')).toBe(true)
    expect(await vault.open('refresh:test')).toBe('value')
  })

  it('V-3 — a tampered entry is refused, not returned as garbage', async () => {
    const dir = root()
    const vault = createVault({ userDataDir: dir, safeStorage: safeDouble('basic_text'), passphrase: 'correct horse battery' })
    await vault.seal('refresh:test', 'value')
    const path = join(dir, 'auth', 'vault-passphrase.json')
    const file = JSON.parse(readFileSync(path, 'utf8')) as { entries: Record<string, { data: string }> }
    const entry = file.entries['refresh:test']
    if (entry !== undefined) entry.data = Buffer.from('tampered').toString('base64')
    writeFileSync(path, JSON.stringify(file))
    expect(await vault.open('refresh:test')).toBeNull()
  })
})
