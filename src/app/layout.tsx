import type { Metadata, Viewport } from 'next'
import '@fontsource/orbitron/500.css'
import '@fontsource/orbitron/700.css'
import '@fontsource/orbitron/900.css'
import '@fontsource/rajdhani/400.css'
import '@fontsource/rajdhani/500.css'
import '@fontsource/rajdhani/600.css'
import '@fontsource/rajdhani/700.css'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
import '@fontsource/jetbrains-mono/700.css'
// Cyrillic companions: Rajdhani/Orbitron are Latin-only, so these take over
// for Russian text via their cyrillic unicode-range subsets.
import '@fontsource-variable/exo-2/wght.css'
import '@fontsource-variable/exo-2/wght-italic.css'
import '@fontsource/russo-one/400.css'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: process.env.NEXT_PUBLIC_APP_NAME || 'NEON LEAGUE',
    template: `%s · ${process.env.NEXT_PUBLIC_APP_NAME || 'NEON LEAGUE'}`
  },
  description:
    'Турнирный лидерборд в реальном времени: команды, индивидуальный зачёт и сетка плей-офф.',
  robots: { index: false, follow: false }
}

export const viewport: Viewport = {
  themeColor: '#04060d',
  width: 'device-width',
  initialScale: 1
}

const themeScript = `
  (function () {
    try {
      var stored = localStorage.getItem('neon-league-theme');
      if (stored === 'light' || stored === 'dark') {
        document.documentElement.dataset.theme = stored;
      }
    } catch (error) {}
  })();
`

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
