import { CyberBackground } from '@/components/cyber-background'
import { ThemeToggle } from '@/components/theme-toggle'

export default function AdminAuthLayout({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <CyberBackground />
      <div className="absolute right-4 top-4 z-20">
        <ThemeToggle />
      </div>
      <div className="relative z-10 w-full">{children}</div>
    </div>
  )
}
