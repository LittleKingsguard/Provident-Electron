// src/shared/auth-channels.ts — **THE AUTH BRIDGE'S NAMES** (`D-567`/A2). Data only: five invoke routes and one delivery
// signal. The delivery carries the post-act `AuthStatus` (the renderer already receives a snapshot, never a token).
export const IPC_AUTH_STATUS = 'provident:auth:status'
export const IPC_AUTH_LOGIN = 'provident:auth:login'
export const IPC_AUTH_LOGIN_OS = 'provident:auth:login-os'
export const IPC_AUTH_LOGIN_PROVIDER = 'provident:auth:login-provider'
export const IPC_AUTH_LOGOUT = 'provident:auth:logout'
export const IPC_AUTH_SETUP = 'provident:auth:setup'
export const IPC_AUTH_PROVIDER_SECRET = 'provident:auth:provider-secret'
export const IPC_AUTH_PROVIDER_SECRETS = 'provident:auth:provider-secrets'
export const IPC_AUTH_CHANGED = 'provident:auth:changed'
