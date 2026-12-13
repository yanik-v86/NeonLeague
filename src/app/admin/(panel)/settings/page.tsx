import type { Metadata } from 'next'
import { AdminPageHeader } from '@/components/admin/page-header'
import { SettingsForm } from '@/components/admin/settings-form'
import { UploadsCleaner } from '@/components/admin/uploads-cleaner'
import { getSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Настройки' }

export default async function AdminSettingsPage() {
  const settings = await getSettings()
  return (
    <>
      <AdminPageHeader
        eyebrow="display configuration"
        title="Настройки события"
        description="Название, даты, площадка, призовой фонд и тексты публичных экранов."
      />
      <SettingsForm initial={settings} />
      <UploadsCleaner />
    </>
  )
}
