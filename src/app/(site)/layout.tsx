import { CyberBackground } from '@/components/cyber-background'
import { RealtimeProvider } from '@/components/realtime-provider'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'

export default async function SiteLayout({
  children
}: {
  children: React.ReactNode
}) {
  const settings = await getSettings()
  return (
    <RealtimeProvider>
      <CyberBackground />
      <div className="relative z-10 flex min-h-screen flex-col">
        <SiteHeader eventName={settings.eventName} eventDates={settings.eventDates} />
        <main className="flex-1">{children}</main>
        <SiteFooter settings={settings} />
      </div>
    </RealtimeProvider>
  )
}
