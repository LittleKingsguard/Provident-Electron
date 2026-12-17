// src/main/auth/vault.ts — **THE CONFIDENTIAL-DATA PORT** (`D-570`, `D-577`/A4): refresh tokens and optional provider secrets
// are sealed at rest. The primary arm is the OS store through `safeStorage`; a `basic_text`/absent keyring is REFUSED, never
// silently used; the fallback is an explicit passphrase vault (scrypt-derived AES-256-GCM). The file is 0600 and carries
// only ciphertext. Access tokens are never written — the service keeps them in memory.
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

export interface SafeStorageLike {
  isEncryptionAvailable(): boolean
  getSelectedStorageBackend?(): string
  isAsyncEncryptionAvailable?(): Promise<boolean>
  encryptStringAsync?(plaintext: string): Promise<Buffer>
  decryptStringAsync?(encrypted: Buffer): Promise<{ readonly result: string; readonly shouldReEncrypt: boolean }>
  encryptString?(plaintext: string): Buffer
  decryptString?(encrypted: Buffer): string
}

export type VaultArm = 'safeStorage' | 'passphrase' | 'unavailable'

export interface Vault {
  arm(): Promise<VaultArm>
  seal(key: string, plaintext: string): Promise<boolean>
  open(key: string): Promise<string | null>
  remove(key: string): Promise<boolean>
  keys(): Promise<readonly string[]>
}

export interface VaultOptions {
  readonly userDataDir: string
  readonly safeStorage?: SafeStorageLike
  /** **THE EXPLICIT FALLBACK**; a host without a keyring and without this answers `unavailable`, never plaintext. */
  readonly passphrase?: string
  /** The operator's explicit choice: use the passphrase arm even where an OS keyring is available. */
  readonly forcePassphrase?: boolean
}

interface SafeFile {
  readonly version: 1
  readonly arm: 'safeStorage'
  readonly entries: Record<string, string>
}
interface PassFile {
  readonly version: 1
  readonly arm: 'passphrase'
  readonly salt: string
  readonly entries: Record<string, { readonly iv: string; readonly tag: string; readonly data: string }>
}
type VaultFile = SafeFile | PassFile

const SAFE_FILE = join('auth', 'vault-safe.json')
const PASS_FILE = join('auth', 'vault-passphrase.json')
const PARAMS = { N: 32_768, r: 8, p: 1, keylen: 32 } as const
const MAXMEM = 64 * 1024 * 1024

const derive = (passphrase: string, salt: Buffer): Buffer =>
  scryptSync(passphrase, salt, PARAMS.keylen, { N: PARAMS.N, r: PARAMS.r, p: PARAMS.p, maxmem: MAXMEM })

const readFile = <T extends VaultFile>(path: string, arm: T['arm']): T | null => {
  let text: string
  try {
    text = readFileSync(path, 'utf8')
  } catch {
    return null
  }
  try {
    const parsed: unknown = JSON.parse(text)
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    const row = parsed as { version?: unknown; arm?: unknown; entries?: unknown }
    if (row.version !== 1 || row.arm !== arm || row.entries === null || typeof row.entries !== 'object' || Array.isArray(row.entries)) return null
    return parsed as T
  } catch {
    return null
  }
}

const writeFile = (path: string, file: VaultFile): boolean => {
  try {
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
    const temp = `${path}.${String(process.pid)}.${randomBytes(4).toString('hex')}.tmp`
    writeFileSync(temp, JSON.stringify(file, null, 2), { encoding: 'utf8', mode: 0o600 })
    renameSync(temp, path)
    return true
  } catch {
    return false
  }
}

export function createVault(options: VaultOptions): Vault {
  const safeStorage = options.safeStorage
  const passphrase = typeof options.passphrase === 'string' && options.passphrase !== '' ? options.passphrase : null
  const safePath = join(options.userDataDir, SAFE_FILE)
  const passPath = join(options.userDataDir, PASS_FILE)
  let resolved: VaultArm | null = null

  const resolveArm = async (): Promise<VaultArm> => {
    if (resolved !== null) return resolved
    if (safeStorage !== undefined && options.forcePassphrase !== true) {
      let available = false
      try {
        // **A `basic_text` BACKEND IS NOT PROTECTION** (`D-570`): it is a hard refusal even when Electron says encryption is
        // available, because the key is a hardcoded plaintext password.
        if (safeStorage.getSelectedStorageBackend?.() === 'basic_text') available = false
        else if (safeStorage.isAsyncEncryptionAvailable !== undefined) available = await safeStorage.isAsyncEncryptionAvailable()
        else available = safeStorage.isEncryptionAvailable()
      } catch {
        available = false
      }
      if (available) {
        resolved = 'safeStorage'
        return resolved
      }
    }
    resolved = passphrase === null ? 'unavailable' : 'passphrase'
    return resolved
  }

  const safeEntries = (): Record<string, string> => {
    const file = readFile<SafeFile>(safePath, 'safeStorage')
    return file === null ? {} : file.entries
  }
  const passFile = (): PassFile => {
    const file = readFile<PassFile>(passPath, 'passphrase')
    return file ?? { version: 1, arm: 'passphrase', salt: randomBytes(16).toString('base64'), entries: {} }
  }

  const safeEncrypt = async (plaintext: string): Promise<string | null> => {
    if (safeStorage === undefined) return null
    try {
      if (safeStorage.encryptStringAsync !== undefined) return (await safeStorage.encryptStringAsync(plaintext)).toString('base64')
      if (safeStorage.encryptString !== undefined) return safeStorage.encryptString(plaintext).toString('base64')
    } catch {
      /* a keychain prompt refused: the caller sees a false, never a downgrade */
    }
    return null
  }
  const safeDecrypt = async (ciphertext: string): Promise<string | null> => {
    if (safeStorage === undefined) return null
    try {
      const buffer = Buffer.from(ciphertext, 'base64')
      if (safeStorage.decryptStringAsync !== undefined) return (await safeStorage.decryptStringAsync(buffer)).result
      if (safeStorage.decryptString !== undefined) return safeStorage.decryptString(buffer)
    } catch {
      /* an OS key change makes the entry unreadable; the caller re-authenticates */
    }
    return null
  }

  const passEncrypt = (file: PassFile, plaintext: string): { iv: string; tag: string; data: string } | null => {
    if (passphrase === null) return null
    try {
      const key = derive(passphrase, Buffer.from(file.salt, 'base64'))
      const iv = randomBytes(12)
      const cipher = createCipheriv('aes-256-gcm', key, iv)
      const data = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
      return { iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data: data.toString('base64') }
    } catch {
      return null
    }
  }
  const passDecrypt = (file: PassFile, entry: { iv: string; tag: string; data: string }): string | null => {
    if (passphrase === null) return null
    try {
      const key = derive(passphrase, Buffer.from(file.salt, 'base64'))
      const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(entry.iv, 'base64'))
      decipher.setAuthTag(Buffer.from(entry.tag, 'base64'))
      return Buffer.concat([decipher.update(Buffer.from(entry.data, 'base64')), decipher.final()]).toString('utf8')
    } catch {
      return null
    }
  }

  return {
    arm: resolveArm,
    async seal(key: string, plaintext: string): Promise<boolean> {
      const arm = await resolveArm()
      if (arm === 'unavailable') return false
      if (arm === 'safeStorage') {
        const ciphertext = await safeEncrypt(plaintext)
        if (ciphertext === null) return false
        const entries = safeEntries()
        entries[key] = ciphertext
        return writeFile(safePath, { version: 1, arm: 'safeStorage', entries })
      }
      const file = passFile()
      const entry = passEncrypt(file, plaintext)
      if (entry === null) return false
      file.entries[key] = entry
      return writeFile(passPath, file)
    },
    async open(key: string): Promise<string | null> {
      const arm = await resolveArm()
      if (arm === 'safeStorage') {
        const ciphertext = safeEntries()[key]
        return ciphertext === undefined ? null : safeDecrypt(ciphertext)
      }
      if (arm === 'passphrase') {
        const file = readFile<PassFile>(passPath, 'passphrase')
        const entry = file?.entries[key]
        return file === null || entry === undefined ? null : passDecrypt(file, entry)
      }
      return null
    },
    async remove(key: string): Promise<boolean> {
      const arm = await resolveArm()
      if (arm === 'safeStorage') {
        const entries = safeEntries()
        if (!(key in entries)) return false
        delete entries[key]
        return writeFile(safePath, { version: 1, arm: 'safeStorage', entries })
      }
      if (arm === 'passphrase') {
        const file = readFile<PassFile>(passPath, 'passphrase')
        if (file === null || !(key in file.entries)) return false
        delete file.entries[key]
        return writeFile(passPath, file)
      }
      return false
    },
    async keys(): Promise<readonly string[]> {
      const arm = await resolveArm()
      if (arm === 'safeStorage') return Object.keys(safeEntries())
      if (arm === 'passphrase') return Object.keys(readFile<PassFile>(passPath, 'passphrase')?.entries ?? {})
      return []
    },
  }
}
