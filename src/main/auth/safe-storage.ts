// src/main/auth/safe-storage.ts — the Electron adapter for the vault port (`D-570`, A4). The core never imports `electron`;
// this file is the one site that does, so a node battery can drive the vault with a recording double.
import { safeStorage } from 'electron'

import type { SafeStorageLike } from './vault.js'

export const electronSafeStorage: SafeStorageLike = {
  isEncryptionAvailable: () => safeStorage.isEncryptionAvailable(),
  getSelectedStorageBackend: () => safeStorage.getSelectedStorageBackend(),
  isAsyncEncryptionAvailable: () => safeStorage.isAsyncEncryptionAvailable(),
  encryptStringAsync: (plaintext) => safeStorage.encryptStringAsync(plaintext),
  decryptStringAsync: async (encrypted) => {
    const answer = await safeStorage.decryptStringAsync(encrypted)
    return { result: answer.result, shouldReEncrypt: answer.shouldReEncrypt }
  },
  encryptString: (plaintext) => safeStorage.encryptString(plaintext),
  decryptString: (encrypted) => safeStorage.decryptString(encrypted),
}
