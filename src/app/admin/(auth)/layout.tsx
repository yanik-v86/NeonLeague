import { CyberBackground } from '@/components/cyber-background'

export default function AdminAuthLayout({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <CyberBackground />
      <div className="relative z-10 w-full">{children}</div>
    </div>
  )
}
