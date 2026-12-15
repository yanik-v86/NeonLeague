'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ArrowLeft, Loader2, Save, Sparkles, Trash2 } from 'lucide-react'
import { AdminCard } from '@/components/admin/page-header'
import { ImageUpload } from '@/components/admin/image-upload'
import { PlayerAvatar } from '@/components/player-avatar'
import { TeamLogo } from '@/components/team-logo'
import { cn, hexToRgba } from '@/lib/utils'

export type TeamOption = {
  id: string
  name: string
  tag: string
  logoUrl: string | null
  accentColor: string
}

export type GameAccountOption = {
  id: string
  name: string
  shortName: string | null
  slug: string
}

export type PlayerFormValue = {
  id?: string
  nickname: string
  fullName: string
  role: string
  country: string
  photoUrl: string
  teamId: string
  isActive: boolean
}

export const emptyPlayer: PlayerFormValue = {
  nickname: '',
  fullName: '',
  role: '',
  country: '',
  photoUrl: '',
  teamId: '',
  isActive: true
}

export function PlayerForm({
  initial,
  mode,
  teams,
  games,
  accounts: initialAccounts = [],
  currentPoints
}: {
  initial: PlayerFormValue
  mode: 'create' | 'edit'
  teams: TeamOption[]
  games: GameAccountOption[]
  accounts?: { gameId: string; externalId: string }[]
  currentPoints?: number
}) {
  const router = useRouter()
  const [value, setValue] = useState<PlayerFormValue>(initial)
  const [accounts, setAccounts] = useState<Record<string, string>>(() =>
    Object.fromEntries(initialAccounts.map((account) => [account.gameId, account.externalId]))
  )
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = <K extends keyof PlayerFormValue>(key: K, next: PlayerFormValue[K]) =>
    setValue((current) => ({ ...current, [key]: next }))

  const selectedTeam = teams.find((team) => team.id === value.teamId)
  const accent = selectedTeam?.accentColor || '#22d3ee'

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const payload = {
        nickname: value.nickname,
        fullName: value.fullName || null,
        role: value.role || null,
        country: value.country || null,
        photoUrl: value.photoUrl || null,
        teamId: value.teamId || null,
        isActive: value.isActive,
        accounts: games.map((game) => ({
          gameId: game.id,
          externalId: (accounts[game.id] || '').trim()
        }))
      }
      const response = await fetch(
        mode === 'create' ? '/api/admin/players' : `/api/admin/players/${value.id}`,
        {
          method: mode === 'create' ? 'POST' : 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }
      )
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(data.error || 'Не удалось сохранить игрока')
        return
      }
      router.push('/admin/players')
      router.refresh()
    } catch {
      setError('Сервер недоступен. Попробуйте ещё раз.')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!value.id) return
    if (
      !window.confirm(
        `Удалить игрока ${value.nickname}? Его индивидуальные баллы исчезнут из зачёта.`
      )
    ) {
      return
    }
    setDeleting(true)
    setError(null)
    try {
      const response = await fetch(`/api/admin/players/${value.id}`, { method: 'DELETE' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(data.error || 'Не удалось удалить игрока')
        return
      }
      router.push('/admin/players')
      router.refresh()
    } catch {
      setError('Сервер недоступен')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-5">
        {mode === 'edit' && typeof currentPoints === 'number' && (
          <div className="flex flex-wrap items-center justify-between gap-3 border border-cyan/20 bg-cyan/[0.04] px-4 py-3">
            <div className="flex items-center gap-3">
              <Sparkles className="h-4 w-4 text-cyan" />
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
                  индивидуальные баллы
                </div>
                <div className="font-display text-lg font-black tabular-nums text-cyan">
                  {currentPoints}
                </div>
              </div>
            </div>
            <Link href="/admin/points" className="btn-ghost">
              Начислить / скорректировать
            </Link>
          </div>
        )}

        <AdminCard title="Профиль игрока" description="Данные для индивидуального зачёта">
          <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
            <div>
              <label className="label" htmlFor="player-nickname">
                Никнейм *
              </label>
              <input
                id="player-nickname"
                className="input font-mono"
                value={value.nickname}
                onChange={(event) => set('nickname', event.target.value)}
                placeholder="Nox"
                required
                maxLength={40}
              />
            </div>
            <div>
              <label className="label" htmlFor="player-fullname">
                Имя и фамилия
              </label>
              <input
                id="player-fullname"
                className="input"
                value={value.fullName}
                onChange={(event) => set('fullName', event.target.value)}
                placeholder="Никита Волков"
                maxLength={100}
              />
            </div>
            <div>
              <label className="label" htmlFor="player-role">
                Роль / амплуа
              </label>
              <input
                id="player-role"
                className="input"
                value={value.role}
                onChange={(event) => set('role', event.target.value)}
                placeholder="Дуэлянт"
                maxLength={60}
              />
            </div>
            <div>
              <label className="label" htmlFor="player-country">
                Страна / регион
              </label>
              <input
                id="player-country"
                className="input"
                value={value.country}
                onChange={(event) => set('country', event.target.value)}
                placeholder="RU"
                maxLength={60}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="player-team">
                Команда
              </label>
              <select
                id="player-team"
                className="select"
                value={value.teamId}
                onChange={(event) => set('teamId', event.target.value)}
              >
                <option value="">Без команды / свободный агент</option>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name} · {team.tag}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <ImageUpload
                label="Фотография игрока"
                hint="Квадратное изображение или портрет"
                value={value.photoUrl}
                onChange={(url) => set('photoUrl', url)}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="flex cursor-pointer items-center gap-3 border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={value.isActive}
                  onChange={(event) => set('isActive', event.target.checked)}
                  className="h-4 w-4 accent-cyan"
                />
                <span>
                  <span className="block font-display text-[11px] font-bold uppercase tracking-[0.08em] text-slate-200">
                    Активный игрок
                  </span>
                  <span className="block text-xs text-slate-400">
                    Неактивные игроки скрываются из публичного индивидуального зачёта.
                  </span>
                </span>
              </label>
            </div>
          </div>
        </AdminCard>

        <AdminCard
          title="Игровые аккаунты"
          description="ID игрока на игровых серверах для интеграции по API"
        >
          <div className="space-y-4 p-4 sm:p-5">
            <p className="text-xs leading-relaxed text-slate-400">
              Сервер присылает статистику по игровому ID — сайт сопоставляет её с игроком
              и начисляет баллы. Для Counter-Strike можно указать SteamID64 (начинается с
              7656119…), для Minecraft — UUID или никнейм, либо любой свой идентификатор,
              согласованный с игровым сервером. Поле можно оставить пустым: тогда сервер
              сможет отправить статистику по ID игрока на сайте или никнейму из состава
              матча.
            </p>
            {games.length === 0 ? (
              <p className="text-xs text-slate-400">
                В каталоге пока нет игр — добавьте игру в разделе «Игры».
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {games.map((game) => (
                  <div key={game.id}>
                    <label className="label" htmlFor={`player-account-${game.id}`}>
                      {game.shortName || game.name}
                    </label>
                    <input
                      id={`player-account-${game.id}`}
                      className="input font-mono text-xs"
                      value={accounts[game.id] || ''}
                      onChange={(event) =>
                        setAccounts((current) => ({
                          ...current,
                          [game.id]: event.target.value
                        }))
                      }
                      placeholder={
                        game.slug.startsWith('cs')
                          ? 'SteamID64 или свой ID'
                          : 'UUID / никнейм / свой ID'
                      }
                      maxLength={120}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </AdminCard>

        {error && (
          <div className="border border-rose-500/30 bg-rose-500/[0.06] px-4 py-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border border-white/[0.07] bg-abyss/80 px-4 py-3">
          <Link href="/admin/players" className="btn-ghost">
            <ArrowLeft className="h-3.5 w-3.5" />
            Назад
          </Link>
          <div className="flex items-center gap-2">
            {mode === 'edit' && (
              <button
                type="button"
                onClick={remove}
                className="btn-danger"
                disabled={deleting || saving}
              >
                {deleting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                Удалить
              </button>
            )}
            <button type="submit" className="btn-solid" disabled={saving || deleting}>
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {saving ? 'Сохранение…' : mode === 'create' ? 'Создать игрока' : 'Сохранить'}
            </button>
          </div>
        </div>
      </div>

      <div className="xl:sticky xl:top-8 xl:self-start">
        <div className="mb-2 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.22em] text-slate-400">
          <span>live preview</span>
          <span className="text-cyan/75">player card</span>
        </div>
        <div
          className="relative overflow-hidden border border-white/10 bg-abyss p-5"
          style={{ boxShadow: `0 0 50px ${hexToRgba(accent, 0.08)}` }}
        >
          <div
            className="absolute inset-x-0 top-0 h-px"
            style={{ backgroundColor: accent }}
          />
          <div className="flex flex-col items-center text-center">
            <PlayerAvatar
              name={value.nickname || 'Player'}
              photoUrl={value.photoUrl || null}
              accentColor={accent}
              className="h-24 w-24"
            />
            <h3 className="mt-3 font-display text-lg font-black uppercase tracking-[0.08em] text-white">
              {value.nickname || 'НИКНЕЙМ'}
            </h3>
            <p className="mt-0.5 text-sm text-slate-400">
              {value.fullName || 'Имя и фамилия'}
            </p>
            <div className="mt-3 inline-flex items-center gap-2 border border-white/[0.08] bg-white/[0.02] px-2.5 py-1.5">
              {selectedTeam ? (
                <>
                  <TeamLogo
                    name={selectedTeam.name}
                    tag={selectedTeam.tag}
                    logoUrl={selectedTeam.logoUrl}
                    accentColor={selectedTeam.accentColor}
                    className="h-5 w-5 rounded-[2px]"
                  />
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-300">
                    {selectedTeam.tag}
                  </span>
                </>
              ) : (
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                  free agent
                </span>
              )}
            </div>
            <div className="mt-3 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
              <span>{value.role || 'роль'}</span>
              {value.country && (
                <>
                  <span className="h-3 w-px bg-white/10" />
                  <span>{value.country}</span>
                </>
              )}
            </div>
            {!value.isActive && (
              <span className="mt-3 border border-rose-400/25 bg-rose-400/[0.06] px-2 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-rose-300">
                скрыт из зачёта
              </span>
            )}
          </div>
          <div className="mt-4 border-t border-white/[0.06] pt-3 text-center font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
            карточка индивидуального зачёта
          </div>
        </div>
        <p
          className={cn(
            'mt-3 text-center font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400'
          )}
        >
          баллы начисляются на странице «Баллы и зачёт»
        </p>
      </div>
    </form>
  )
}
