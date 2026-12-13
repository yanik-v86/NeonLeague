import { redirect } from 'next/navigation'
import { AdminNav } from '@/components/admin/admin-nav'
import { isAdmin } from '@/lib/auth'
import { getSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'

export default async function AdminPanelLayout({
  children
}: {
  children: React.ReactNode
}) {
  if (!(await isAdmin())) redirect('/admin/login')
  const settings = await getSettings()

  return (
    <div className="relative min-h-screen bg-[#04070e]">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 bg-grid opacity-30 [background-size:64px_64px] [mask-image:radial-gradient(ellipse_80%_60%_at_50%_0%,black,transparent_80%)]"
      />
      <div className="pointer-events-none fixed inset-x-0 top-0 z-0 h-px bg-gradient-to-r from-transparent via-cyan/30 to-transparent" />
      <AdminNav eventName={settings.eventName} />
      <div className="relative z-10 md:pl-[248px]">
        <div className="mx-auto w-full max-w-[1480px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </div>
    </div>
  )
}
