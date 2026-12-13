import { createServer } from 'node:http'
import next from 'next'
import { Server } from 'socket.io'
import nextEnv from '@next/env'

const { loadEnvConfig } = nextEnv

const dev = process.env.NODE_ENV !== 'production'
loadEnvConfig(process.cwd(), dev)

const hostname = process.env.HOSTNAME || '0.0.0.0'
const port = Number.parseInt(process.env.PORT || '3000', 10)

const app = next({ dev, hostname, port })
const handle = app.getRequestHandler()

await app.prepare()

const server = createServer((req, res) => {
  handle(req, res).catch((error) => {
    console.error('Request failed', error)
    res.statusCode = 500
    res.end('Internal server error')
  })
})

const io = new Server(server, {
  path: '/socket.io',
  serveClient: false,
  cors: { origin: true, credentials: false },
  pingInterval: 20000,
  pingTimeout: 25000
})

globalThis.__neonIO = io

io.on('connection', (socket) => {
  socket.emit('neon:connected', { at: new Date().toISOString() })
})

server.on('error', (error) => {
  console.error('Server error', error)
  process.exit(1)
})

server.listen(port, hostname, () => {
  console.log(
    `> Neon League ready on http://${hostname}:${port} (${dev ? 'development' : 'production'})`
  )
})

function shutdown() {
  io.close()
  server.close(() => process.exit(0))
  setTimeout(() => process.exit(1), 5000).unref()
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
