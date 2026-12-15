import { createHash, randomBytes } from 'node:crypto'

export const API_TOKEN_PREFIX = 'nl_srv_'

/** Creates a new plaintext server token. It is shown to the admin only once. */
export function generateApiToken() {
  return `${API_TOKEN_PREFIX}${randomBytes(32).toString('base64url')}`
}

/** Tokens are stored as SHA-256 hashes; the plaintext never touches the DB. */
export function hashApiToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}
