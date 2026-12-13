import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const root = process.cwd()
const out = path.join(root, 'public', 'demo')

const teams = [
  { slug: 'void-runners', name: 'VOID RUNNERS', tag: 'VR', color: '#e879f9', players: ['Nox', 'Wraith', 'Pulse', 'Kira'] },
  { slug: 'neon-sharks', name: 'NEON SHARKS', tag: 'NSH', color: '#22d3ee', players: ['Ripley', 'Jaws', 'Tide', 'Hunter'] },
  { slug: 'cyber-wolves', name: 'CYBER WOLVES', tag: 'CW', color: '#a3e635', players: ['Fenrir', 'Luna', 'Rook', 'Stalker'] },
  { slug: 'phantom-byte', name: 'PHANTOM BYTE', tag: 'PB', color: '#a78bfa', players: ['Cipher', 'Echo', 'Nova', 'Glitch'] },
  { slug: 'quantum-edge', name: 'QUANTUM EDGE', tag: 'QE', color: '#fb923c', players: ['Qubit', 'Vector', 'Ion', 'Zen'] },
  { slug: 'ghost-protocol', name: 'GHOST PROTOCOL', tag: 'GP', color: '#f472b6', players: ['Specter', 'Phantom', 'Wisp', 'Shade'] },
  { slug: 'iron-circuit', name: 'IRON CIRCUIT', tag: 'IC', color: '#60a5fa', players: ['Volt', 'Gear', 'Forge', 'Flint'] },
  { slug: 'data-reapers', name: 'DATA REAPERS', tag: 'DR', color: '#f87171', players: ['Reaper', 'Scythe', 'Hex', 'Doom'] }
]

const logo = (team) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0c1424"/>
      <stop offset="1" stop-color="#04060d"/>
    </linearGradient>
    <linearGradient id="line" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${team.color}" stop-opacity="0.95"/>
      <stop offset="1" stop-color="${team.color}" stop-opacity="0.25"/>
    </linearGradient>
    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="7" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M20 0H0V20" fill="none" stroke="${team.color}" stroke-opacity="0.08"/>
    </pattern>
  </defs>
  <path d="M200 20 L356 110 L356 290 L200 380 L44 290 L44 110 Z" fill="url(#bg)" stroke="url(#line)" stroke-width="3"/>
  <path d="M200 34 L344 116 L344 284 L200 366 L56 284 L56 116 Z" fill="none" stroke="${team.color}" stroke-opacity="0.28"/>
  <path d="M200 20 L356 110 L356 290 L200 380 L44 290 L44 110 Z" fill="url(#grid)" opacity="0.8"/>
  <path d="M78 144 L78 116 L96 116 M322 144 L322 116 L304 116 M78 256 L78 284 L96 284 M322 256 L322 284 L304 284" fill="none" stroke="${team.color}" stroke-width="3" filter="url(#glow)"/>
  <path d="M108 214 L140 198 L140 166 L172 148" fill="none" stroke="${team.color}" stroke-opacity="0.35" stroke-width="2"/>
  <path d="M292 214 L260 198 L260 166 L228 148" fill="none" stroke="${team.color}" stroke-opacity="0.35" stroke-width="2"/>
  <circle cx="200" cy="200" r="112" fill="none" stroke="${team.color}" stroke-opacity="0.15" stroke-dasharray="3 10"/>
  <text x="200" y="238" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="112" font-weight="900" fill="${team.color}" letter-spacing="2" filter="url(#glow)">${team.tag}</text>
  <text x="200" y="286" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="17" font-weight="700" fill="#94a3b8" letter-spacing="9">ESPORTS</text>
  <text x="200" y="104" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="13" fill="${team.color}" fill-opacity="0.7" letter-spacing="5">SEASON 04</text>
</svg>`

const cover = (team, index) => {
  const tilt = index % 2 === 0 ? -1 : 1
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 800" width="1600" height="800">
  <defs>
    <linearGradient id="base" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#05070f"/>
      <stop offset="0.55" stop-color="#070c18"/>
      <stop offset="1" stop-color="#04060d"/>
    </linearGradient>
    <radialGradient id="glow" cx="80%" cy="20%" r="80%">
      <stop offset="0" stop-color="${team.color}" stop-opacity="0.32"/>
      <stop offset="0.55" stop-color="${team.color}" stop-opacity="0.05"/>
      <stop offset="1" stop-color="${team.color}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="sweep" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${team.color}" stop-opacity="0"/>
      <stop offset="0.5" stop-color="${team.color}" stop-opacity="0.2"/>
      <stop offset="1" stop-color="${team.color}" stop-opacity="0"/>
    </linearGradient>
    <pattern id="grid" width="64" height="64" patternUnits="userSpaceOnUse">
      <path d="M64 0H0V64" fill="none" stroke="${team.color}" stroke-opacity="0.1"/>
    </pattern>
    <filter id="blur"><feGaussianBlur stdDeviation="46"/></filter>
  </defs>
  <rect width="1600" height="800" fill="url(#base)"/>
  <rect width="1600" height="800" fill="url(#glow)"/>
  <rect width="1600" height="800" fill="url(#grid)" opacity="0.55"/>
  <g opacity="0.55" filter="url(#blur)">
    <circle cx="1310" cy="170" r="190" fill="${team.color}" fill-opacity="0.18"/>
    <circle cx="180" cy="710" r="170" fill="${team.color}" fill-opacity="0.12"/>
  </g>
  <g transform="translate(1600 0) scale(${tilt} 1)">
    <path d="M300 0 L700 0 L400 800 L0 800 Z" fill="url(#sweep)" opacity="0.55"/>
    <path d="M780 0 L840 0 L540 800 L480 800 Z" fill="${team.color}" opacity="0.22"/>
  </g>
  <g font-family="Arial, Helvetica, sans-serif">
    <text x="1040" y="560" font-size="520" font-weight="900" fill="${team.color}" fill-opacity="0.09" letter-spacing="-20">${team.tag}</text>
    <text x="96" y="92" font-size="20" font-weight="700" fill="${team.color}" letter-spacing="8">NEON LEAGUE · SEASON 04</text>
    <text x="96" y="660" font-size="96" font-weight="900" fill="#e2e8f0" letter-spacing="2">${team.name}</text>
    <text x="100" y="716" font-size="24" fill="#7dd3fc" fill-opacity="0.7" letter-spacing="6">TEAM PROFILE // ${String(index + 1).padStart(2, '0')}</text>
    <text x="1500" y="740" text-anchor="end" font-size="18" fill="#94a3b8" letter-spacing="4">CYBER ARENA · MOSCOW</text>
  </g>
  <g stroke="${team.color}" stroke-width="2" opacity="0.8">
    <path d="M96 120 H320 M96 130 H240" />
    <path d="M96 744 H556" />
  </g>
  <g fill="${team.color}" opacity="0.7">
    <rect x="1240" y="96" width="8" height="40"/><rect x="1256" y="104" width="5" height="32"/>
    <rect x="1268" y="92" width="12" height="44"/><rect x="1286" y="108" width="4" height="28"/>
  </g>
  <rect x="60" y="60" width="1480" height="680" fill="none" stroke="${team.color}" stroke-opacity="0.18"/>
</svg>`
}

await mkdir(path.join(out, 'logos'), { recursive: true })
await mkdir(path.join(out, 'covers'), { recursive: true })
await mkdir(path.join(out, 'avatars'), { recursive: true })
await mkdir(path.join(out, 'games'), { recursive: true })

const games = [
  { slug: 'cs2', tag: 'CS2', label: 'TACTICAL FPS', color: '#f59e0b' },
  { slug: 'dota2', tag: 'DOTA 2', label: 'MOBA 5×5', color: '#f87171' }
]

const gameLogo = (game) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#101018"/>
      <stop offset="1" stop-color="#05060c"/>
    </linearGradient>
    <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M20 0H0V20" fill="none" stroke="${game.color}" stroke-opacity="0.08"/>
    </pattern>
  </defs>
  <path d="M200 20 L356 110 L356 290 L200 380 L44 290 L44 110 Z" fill="url(#bg)" stroke="${game.color}" stroke-opacity="0.55" stroke-width="3"/>
  <path d="M200 20 L356 110 L356 290 L200 380 L44 290 L44 110 Z" fill="url(#grid)" opacity="0.8"/>
  <text x="200" y="228" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="72" font-weight="900" fill="${game.color}" letter-spacing="3">${game.tag}</text>
  <text x="200" y="112" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="13" fill="${game.color}" fill-opacity="0.7" letter-spacing="5">${game.label}</text>
</svg>`

const gameCover = (game) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 800" width="1600" height="800">
  <defs>
    <linearGradient id="base" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0a0d16"/>
      <stop offset="0.6" stop-color="#07090f"/>
      <stop offset="1" stop-color="#04060d"/>
    </linearGradient>
    <radialGradient id="glow" cx="78%" cy="18%" r="80%">
      <stop offset="0" stop-color="${game.color}" stop-opacity="0.3"/>
      <stop offset="0.6" stop-color="${game.color}" stop-opacity="0.04"/>
      <stop offset="1" stop-color="${game.color}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="lines" width="46" height="46" patternUnits="userSpaceOnUse">
      <path d="M0 46 L46 0" stroke="${game.color}" stroke-opacity="0.06" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="1600" height="800" fill="url(#base)"/>
  <rect width="1600" height="800" fill="url(#lines)"/>
  <rect width="1600" height="800" fill="url(#glow)"/>
  <text x="90" y="330" font-family="Arial, Helvetica, sans-serif" font-size="170" font-weight="900" fill="${game.color}" letter-spacing="10">${game.tag}</text>
  <text x="96" y="400" font-family="Arial, Helvetica, sans-serif" font-size="28" fill="#94a3b8" letter-spacing="12">${game.label}</text>
  <rect x="60" y="60" width="1480" height="680" fill="none" stroke="${game.color}" stroke-opacity="0.18"/>
</svg>`

for (const game of games) {
  await writeFile(path.join(out, 'games', `${game.slug}.svg`), gameLogo(game))
  await writeFile(path.join(out, 'games', `${game.slug}-cover.svg`), gameCover(game))
}


for (const [index, team] of teams.entries()) {
  await writeFile(path.join(out, 'logos', `${team.slug}.svg`), logo(team))
  await writeFile(path.join(out, 'covers', `${team.slug}.svg`), cover(team, index))
}

const downloads = []
for (const team of teams) {
  for (const [index, nick] of team.players.entries()) {
    const seed = `${nick}-${team.tag}-${index}`
    const url = `https://api.dicebear.com/9.x/bottts-neutral/svg?seed=${encodeURIComponent(seed)}&backgroundColor=0b1120`
    downloads.push(
      fetch(url)
        .then((response) => {
          if (!response.ok) throw new Error(`${response.status} ${url}`)
          return response.text()
        })
        .then((svg) =>
          writeFile(
            path.join(out, 'avatars', `${team.slug}-${nick.toLowerCase()}.svg`),
            svg
          )
        )
    )
  }
}

await Promise.all(downloads)
console.log(`Generated logos and covers for ${teams.length} teams and ${downloads.length} avatars.`)
