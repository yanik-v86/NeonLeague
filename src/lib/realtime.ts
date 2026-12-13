type RealtimeResource =
  | 'leaderboard'
  | 'teams'
  | 'players'
  | 'points'
  | 'tournament'
  | 'games'
  | 'seasons'
  | 'settings'
  | 'all'

type RealtimeGlobal = typeof globalThis & {
  __neonIO?: {
    emit: (event: string, payload: unknown) => void
  }
}

/** Pushes a change notification to every connected display. */
export function broadcast(resource: RealtimeResource = 'all') {
  const io = (globalThis as RealtimeGlobal).__neonIO
  if (!io) return
  io.emit('neon:update', {
    resource,
    at: new Date().toISOString()
  })
}
