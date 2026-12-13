'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { Loader2, Pencil, Plus, Search, Trash2, UserRound } from 'lucide-react'
import { PlayerAvatar } from '@/components/player-avatar'
import { TeamLogo } from '@/components/team-logo'
import { cn, fmtNumber } from '@/lib/utils'

export type AdminPlayerRow = {
  id: string
  nickname: string
  fullName: string | null
  role: string | null
  country: string | null
  photoUrl: string | null
  isActive: boolean
  total: number
  team: { id: string; name: string; tag: string; logoUrl: string | null; accentColor: string } | null
}

export function AdminPlayersTable({
  initialPlayers
}: {
  initialPlayers: AdminPlayerRow[]
}) {
  const router = useRouter()
  const [players, setPlayers] = useState(initialPlayers)
  const [query, setQuery] = useState('')
  const [teamFilter, setTeamFilter] = useState('all')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const teams = useMemo(() => {
    const map = new Map<string, { id: string; name: string; tag: string }>()
    players.forEach((player) => {
      if (player.team) map.set(player.team.id, player.team)
    })
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'ru'))
  }, [players])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return players.filter((player) => {
      if (teamFilter !== 'all' && player.team?.id !== teamFilter) return false
      if (!needle) return true
      return [player.nickname, player.fullName, player.role, player.country, player.team?.name]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(needle)
    })
  }, [players, query, teamFilter])

  const remove = async (player: AdminPlayerRow) => {
    if (!window.confirm(`Удалить игрока ${player.nickname}? Действие необратимо.`)) return
    setDeletingId(player.id)
    setError(null)
    try {
      const response = await fetch(`/api/admin/players/${player.id}`, { method: 'DELETE' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(data.error || 'Не удалось удалить игрока')
        return
      }
      setPlayers((current) => current.filter((item) => item.id !== player.id))
      router.refresh()
    } catch {
      setError('Сервер недоступен')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              className="input py-2 pl-9 text-xs"
              placeholder="Поиск по нику, имени…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <select
            className="select w-full py-2 text-xs sm:w-52"
            value={teamFilter}
            onChange={(event) => setTeamFilter(event.target.value)}
          >
            <option value="all">Все команды</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name} · {team.tag}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
            {filtered.length} / {players.length} игроков
          </span>
          <Link href="/admin/players/new" className="btn-solid">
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

      <div className="border border-white/[0.07] bg-[#070c17]/80">
        {filtered.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead>
                <tr className="border-b border-white/[0.06] bg-white/[0.015]">
                  <th className="px-4 py-2.5 table-head">Игрок</th>
                  <th className="px-4 py-2.5 table-head">Команда</th>
                  <th className="px-4 py-2.5 table-head">Роль</th>
                  <th className="px-4 py-2.5 table-head">Баллы</th>
                  <th className="px-4 py-2.5 table-head">Статус</th>
                  <th className="px-4 py-2.5 text-right table-head">Действия</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((player) => (
                  <tr
                    key={player.id}
                    className="border-b border-white/[0.04] transition-colors last:border-0 hover:bg-white/[0.02]"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <PlayerAvatar
                          name={player.nickname}
                          photoUrl={player.photoUrl}
                          accentColor={player.team?.accentColor}
                          className="h-9 w-9"
                        />
                        <div className="min-w-0">
                          <div className="truncate font-display text-[11px] font-bold uppercase tracking-[0.08em] text-slate-200">
                            {player.nickname}
                          </div>
                          <div className="mt-0.5 truncate font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                            {player.fullName || player.country || '—'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {player.team ? (
                        <div className="flex items-center gap-2">
                          <TeamLogo
                            name={player.team.name}
                            tag={player.team.tag}
                            logoUrl={player.team.logoUrl}
                            accentColor={player.team.accentColor}
                            className="h-6 w-6 rounded-[2px]"
                          />
                          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-slate-400">
                            {player.team.tag}
                          </span>
                        </div>
                      ) : (
                        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-slate-400">
                          free agent
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {player.role || '—'}
                    </td>
                    <td className="px-4 py-3 font-display text-sm font-black tabular-nums text-white">
                      {fmtNumber(player.total)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 border px-1.5 py-0.5 font-mono text-[11px] uppercase tracking-[0.14em]',
                          player.isActive
                            ? 'border-cyan/25 bg-cyan/[0.05] text-cyan/80'
                            : 'border-white/10 bg-white/[0.02] text-slate-400'
                        )}
                      >
                        <span
                          className={cn(
                            'h-1 w-1 rounded-full',
                            player.isActive ? 'bg-cyan' : 'bg-slate-600'
                          )}
                        />
                        {player.isActive ? 'active' : 'hidden'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/admin/players/${player.id}`}
                          className="inline-flex h-8 items-center gap-1.5 border border-white/10 px-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400 transition hover:border-cyan/40 hover:text-cyan"
                        >
                          <Pencil className="h-3 w-3" />
                          изменить
                        </Link>
                        <button
                          type="button"
                          onClick={() => remove(player)}
                          disabled={deletingId === player.id}
                          className="inline-flex h-8 w-8 items-center justify-center border border-white/10 text-slate-400 transition hover:border-rose-400/40 hover:text-rose-300 disabled:opacity-40"
                          title="Удалить игрока"
                        >
                          {deletingId === player.id ? (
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
            <UserRound className="h-8 w-8 text-cyan/70" />
            <p className="font-display text-sm uppercase tracking-[0.14em] text-slate-300">
              {query || teamFilter !== 'all' ? 'Игроки не найдены' : 'Игроков пока нет'}
            </p>
            <p className="text-sm text-slate-400">
              {query || teamFilter !== 'all'
                ? 'Измените фильтры поиска.'
                : 'Добавьте игроков и распределите их по командам.'}
            </p>
            {!query && teamFilter === 'all' && (
              <Link href="/admin/players/new" className="btn-primary mt-1">
                <Plus className="h-3.5 w-3.5" />
                Добавить игрока
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
