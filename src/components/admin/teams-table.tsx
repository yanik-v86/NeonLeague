'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import useSWR from 'swr'
import { Eye, Loader2, Pencil, Plus, Search, Trash2, Users } from 'lucide-react'
import { TeamLogo } from '@/components/team-logo'
import { TeamProfileModal } from '@/components/team-profile-modal'
import type { LeaderboardData, TeamStanding } from '@/lib/types'
import { fmtNumber } from '@/lib/utils'

const fetcher = (url: string) => fetch(url).then((response) => response.json())

export function AdminTeamsTable({ initialData }: { initialData: LeaderboardData }) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [selectedTeam, setSelectedTeam] = useState<TeamStanding | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { data = initialData, mutate } = useSWR<LeaderboardData>(
    '/api/public/leaderboard?all=1',
    fetcher,
    { fallbackData: initialData, refreshInterval: 15000, keepPreviousData: true }
  )

  const teams = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return data.teams
    return data.teams.filter((team) =>
      [team.name, team.tag, team.city, team.motto]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(needle)
    )
  }, [data.teams, query])

  const remove = async (id: string, name: string) => {
    if (
      !window.confirm(
        `Удалить команду ${name}? Команда будет убрана из зачёта и турнирной сетки.`
      )
    ) {
      return
    }
    setDeletingId(id)
    setError(null)
    try {
      const response = await fetch(`/api/admin/teams/${id}`, { method: 'DELETE' })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(payload.error || 'Не удалось удалить команду')
        return
      }
      await mutate()
      router.refresh()
    } catch {
      setError('Сервер недоступен')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            className="input py-2 pl-9 text-xs"
            placeholder="Поиск по названию, тегу, городу…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
            {teams.length} / {data.teams.length} команд
          </span>
          <Link href="/admin/teams/new" className="btn-solid">
            <Plus className="h-3.5 w-3.5" />
            Добавить
          </Link>
        </div>
      </div>

      {error && (
        <div className="mb-4 border border-rose-500/30 bg-rose-500/[0.06] px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      <div className="border border-white/[0.07] bg-abyss/80">
        {teams.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead>
                <tr className="border-b border-white/[0.06] bg-white/[0.015]">
                  <th className="px-4 py-2.5 table-head">#</th>
                  <th className="px-4 py-2.5 table-head">Команда</th>
                  <th className="px-4 py-2.5 table-head">Город</th>
                  <th className="px-4 py-2.5 table-head">Игроки</th>
                  <th className="px-4 py-2.5 table-head">Баллы</th>
                  <th className="px-4 py-2.5 table-head">24 часа</th>
                  <th className="px-4 py-2.5 text-right table-head">Действия</th>
                </tr>
              </thead>
              <tbody>
                {teams.map((team) => (
                  <tr
                    key={team.id}
                    className="border-b border-white/[0.04] transition-colors last:border-0 hover:bg-white/[0.02]"
                  >
                    <td className="px-4 py-3 font-mono text-[12px] tabular-nums text-slate-400">
                      {String(team.rank).padStart(2, '0')}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <TeamLogo
                          name={team.name}
                          tag={team.tag}
                          logoUrl={team.logoUrl}
                          accentColor={team.accentColor}
                          className="h-9 w-9 rounded-sm"
                        />
                        <div className="min-w-0">
                          <div className="truncate font-display text-[11px] font-bold uppercase tracking-[0.08em] text-slate-200">
                            {team.name}
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
                            {team.tag}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {team.city || '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] tabular-nums text-slate-400">
                      {team.playerCount}
                    </td>
                    <td className="px-4 py-3 font-display text-sm font-black tabular-nums text-white">
                      {fmtNumber(team.total)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] tabular-nums text-cyan/90">
                      {team.gain > 0 ? `+${team.gain}` : team.gain}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedTeam(team)}
                          className="inline-flex h-8 w-8 items-center justify-center border border-white/10 text-slate-400 transition hover:border-cyan/40 hover:text-cyan"
                          title="Открыть профиль команды"
                          aria-label={`Открыть профиль команды ${team.name}`}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <Link
                          href={`/admin/teams/${team.id}`}
                          className="inline-flex h-8 items-center gap-1.5 border border-white/10 px-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400 transition hover:border-cyan/40 hover:text-cyan"
                        >
                          <Pencil className="h-3 w-3" />
                          изменить
                        </Link>
                        <button
                          type="button"
                          onClick={() => remove(team.id, team.name)}
                          disabled={deletingId === team.id}
                          className="inline-flex h-8 w-8 items-center justify-center border border-white/10 text-slate-400 transition hover:border-rose-400/40 hover:text-rose-300 disabled:opacity-40"
                          title="Удалить команду"
                        >
                          {deletingId === team.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <Users className="h-8 w-8 text-cyan/70" />
            <p className="font-display text-sm uppercase tracking-[0.14em] text-slate-300">
              {query ? 'Команды не найдены' : 'Команд пока нет'}
            </p>
            <p className="text-sm text-slate-400">
              {query
                ? 'Измените поисковый запрос.'
                : 'Создайте первую команду и добавьте игроков.'}
            </p>
            {!query && (
              <Link href="/admin/teams/new" className="btn-primary mt-1">
                <Plus className="h-3.5 w-3.5" />
                Создать команду
              </Link>
            )}
          </div>
        )}
      </div>
      {selectedTeam && (
        <TeamProfileModal team={selectedTeam} onClose={() => setSelectedTeam(null)} />
      )}
    </div>
  )
}
