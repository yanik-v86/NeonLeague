'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ArrowLeft, ArrowRight, KeyRound, Loader2, ShieldCheck } from 'lucide-react'
import { BrandMark } from '@/components/brand-mark'

export function LoginForm() {
  const router = useRouter()
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(data.error || 'Не удалось войти')
        return
      }
      const next = new URLSearchParams(window.location.search).get('next')
      const target =
        next && next.startsWith('/admin') && !next.startsWith('/admin/login')
          ? next
          : '/admin'
      router.replace(target)
      router.refresh()
    } catch {
      setError('Сервер недоступен. Попробуйте ещё раз.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-[430px]">
      <div className="mb-6 flex items-center justify-center gap-3">
        <BrandMark className="h-12 w-12" />
        <div>
          <div className="font-display text-lg font-bold uppercase tracking-[0.2em] text-white">
            Neon League
          </div>
          <div className="font-mono text-[11px] uppercase tracking-[0.28em] text-cyan/80">
            admin access terminal
          </div>
        </div>
      </div>

      <form
        onSubmit={submit}
        className="panel hud-corners relative overflow-hidden p-6 sm:p-8"
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan/70 to-transparent" />
        <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-cyan/[0.08] blur-3xl" />

        <div className="relative">
          <div className="mb-1 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.24em] text-cyan/90">
            <ShieldCheck className="h-3.5 w-3.5" />
            secure entry
          </div>
          <h1 className="font-display text-xl font-bold uppercase tracking-[0.06em] text-white">
            Авторизация
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Доступ к управлению командами, баллами и турнирной сеткой.
          </p>

          <div className="mt-6 space-y-4">
            <div>
              <label className="label" htmlFor="username">
                Логин
              </label>
              <input
                id="username"
                className="input"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                autoComplete="username"
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="password">
                Пароль
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  type="password"
                  className="input pl-10"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  placeholder="••••••••••"
                  required
                  autoFocus
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-4 border border-rose-500/30 bg-rose-500/[0.06] px-3 py-2 text-sm text-rose-300">
              {error}
            </div>
          )}

          <button type="submit" className="btn-solid mt-6 w-full" disabled={loading}>
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowRight className="h-4 w-4" />
            )}
            {loading ? 'Проверка…' : 'Войти в панель'}
          </button>

          <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-4 font-mono text-[11px] uppercase tracking-[0.16em]">
            <span className="inline-flex items-center gap-1.5 text-slate-400">
              <span className="h-1 w-1 animate-pulse-dot rounded-full bg-cyan" />
              system online
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-slate-400 transition hover:text-cyan"
            >
              <ArrowLeft className="h-3 w-3" />
              на лидерборд
            </Link>
          </div>
        </div>
      </form>

      <p className="mt-4 text-center font-mono text-[11px] uppercase tracking-[0.22em] text-slate-400">
        neon league · административный контур
      </p>
    </div>
  )
}
