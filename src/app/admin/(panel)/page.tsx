import Link from 'next/link'
import type { Metadata } from 'next'
import {
  ArrowUpRight,
  CalendarDays,
  GitBranch,
  Radio,
  Sparkles,
  Trophy,
  UserRound,
  Users,
  Zap
} from 'lucide-react'
import { AdminCard, AdminPageHeader } from '@/components/admin/page-header'
import { QuickAward } from '@/components/admin/quick-award'
import { TeamLogo } from '@/components/team-logo'
import { getLeaderboardData } from '@/lib/leaderboard'
import { getSettings } from '@/lib/settings'
import { getTournamentData } from '@/lib/tournament'
import { cn, fmtDate, fmtNumber, fmtSigned, hexToRgba } from '@/lib/utils'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Панель управления' }

function Stat({
  label,
  value,
  sub,
  icon,
  accent
}: {
  label: string
  value: string
  sub: string
  icon: React.ReactNode
  accent: string
}) {
  return (
    <div className="hud-corners relative border border-white/[0.07] bg-abyss/80 px-4 py-4">
      <div className="flex items-start justify-between">
        <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-slate-400">
          {label}
        </span>
        <span style={{ color: hexToRgba(accent, 0.8) }}>{icon}</span>
      </div>
      <div
        className="mt-2 font-display text-2xl font-black tabular-nums text-white sm:text-3xl"
        style={{ textShadow: `0 0 20px ${hexToRgba(accent, 0.2)}` }}
      >
        {value}
      </div>
      <div className="mt-1 truncate font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
        {sub}
      </div>
    </div>
  )
}

export default async function AdminDashboardPage() {
  const [data, tournament, settings] = await Promise.all([
    getLeaderboardData(),
    getTournamentData(),
    getSettings()
  ])

  const allMatches =
    tournament?.rounds.flatMap((round) => round.matches).filter((match) => !match.isBye) ?? []
  const finished = allMatches.filter((match) => match.status === 'FINISHED').length
  const live = allMatches.filter((match) => match.status === 'LIVE').length
  const progress = allMatches.length ? Math.round((finished / allMatches.length) * 100) : 0

  const quickPlayers = data.players
    .slice()
    .sort((a, b) => a.nickname.localeCompare(b.nickname, 'ru'))
    .map((player) => ({
      id: player.id,
      label: `${player.nickname}${player.team ? ` · ${player.team.tag}` : ''}`
    }))

  return (
    <>
      <AdminPageHeader
        eyebrow="control deck // overview"
        title="Обзор системы"
        description={`${settings.eventName} · ${
          data.scope.season?.name ?? 'сезон'
        } · ${settings.eventDates} · данные обновляются на экранах в реальном времени`}
        actions={
          <>
            <Link href="/admin/teams/new" className="btn-primary">
              <Users className="h-3.5 w-3.5" />
              Новая команда
            </Link>
            <Link href="/admin/points" className="btn-ghost">
              <Sparkles className="h-3.5 w-3.5" />
              Начислить баллы
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Команды"
          value={fmtNumber(data.stats.teams)}
          sub="в лиге"
          icon={<Users className="h-4 w-4" />}
          accent="#22d3ee"
        />
        <Stat
          label="Игроки"
          value={fmtNumber(data.stats.players)}
          sub="активных"
          icon={<UserRound className="h-4 w-4" />}
          accent="#e879f9"
        />
        <Stat
          label="Матчи"
          value={`${finished}/${allMatches.length}`}
          sub={`${live} live · плей-офф`}
          icon={<GitBranch className="h-4 w-4" />}
          accent="#a3e635"
        />
        <Stat
          label="Баллы"
          value={fmtNumber(data.stats.pointsAwarded)}
          sub="начислено всего"
          icon={<Zap className="h-4 w-4" />}
          accent="#fb923c"
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-12">
        <AdminCard
          title="Текущий зачёт"
          description="Топ команд по сумме баллов"
          action={
            <Link
              href="/admin/points"
              className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.16em] text-cyan/90 hover:text-cyan"
            >
              все баллы
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          }
          className="xl:col-span-7"
        >
          {data.teams.length ? (
            <div>
              {data.teams.slice(0, 6).map((team) => {
                const width = Math.max(
                  4,
                  Math.round((team.total / Math.max(data.stats.topTeamScore, 1)) * 100)
                )
                return (
                  <div
                    key={team.id}
                    className="flex items-center gap-3 border-b border-white/[0.04] px-4 py-3 last:border-0 sm:px-5"
                  >
                    <span className="w-6 font-mono text-[12px] tabular-nums text-slate-400">
                      {String(team.rank).padStart(2, '0')}
                    </span>
                    <TeamLogo
                      name={team.name}
                      tag={team.tag}
                      logoUrl={team.logoUrl}
                      accentColor={team.accentColor}
                      className="h-8 w-8 rounded-sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-display text-[11px] font-bold uppercase tracking-[0.08em] text-slate-200">
                          {team.name}
                        </span>
                        <span className="font-display text-sm font-black tabular-nums text-white">
                          {fmtNumber(team.total)}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1 flex-1 overflow-hidden bg-white/[0.05]">
                          <div
                            className="h-full"
                            style={{
                              width: `${width}%`,
                              backgroundColor: team.accentColor,
                              boxShadow: `0 0 8px ${hexToRgba(team.accentColor, 0.6)}`
                            }}
                          />
                        </div>
                        <span
                          className={cn(
                            'w-12 text-right font-mono text-[11px] tabular-nums',
                            team.gain >= 0 ? 'text-cyan/80' : 'text-rose-300/70'
                          )}
                        >
                          {fmtSigned(team.gain)}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="px-5 py-10 text-center">
              <p className="text-sm text-slate-400">Команд пока нет.</p>
              <Link href="/admin/teams/new" className="btn-primary mt-4">
                Создать первую команду
              </Link>
            </div>
          )}
        </AdminCard>

        <AdminCard
          title="Турнирная сетка"
          description={tournament?.name || 'Турнир ещё не создан'}
          action={
            <Link
              href="/admin/tournament"
              className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.16em] text-cyan/90 hover:text-cyan"
            >
              управление
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          }
          className="xl:col-span-5"
        >
          <div className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 border px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.18em]',
                  tournament?.status === 'LIVE'
                    ? 'border-cyan/30 bg-cyan/[0.06] text-cyan'
                    : tournament?.status === 'FINISHED'
                      ? 'border-lime/30 bg-lime/[0.06] text-lime'
                      : 'border-white/10 bg-white/[0.02] text-slate-400'
                )}
              >
                <Radio className="h-2.5 w-2.5" />
                {tournament?.status === 'LIVE'
                  ? 'live'
                  : tournament?.status === 'FINISHED'
                    ? 'finished'
                    : tournament
                      ? 'draft'
                      : 'не создан'}
              </span>
              <span className="font-mono text-[11px] tabular-nums text-slate-400">
                {progress}%
              </span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden bg-white/[0.05]">
              <div
                className="h-full bg-gradient-to-r from-cyan/40 to-cyan"
                style={{ width: `${progress}%`, boxShadow: '0 0 10px rgba(34,211,238,0.5)' }}
              />
            </div>
            <div className="mt-2 flex justify-between font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
              <span>
                {finished} завершено
              </span>
              <span>{allMatches.length} матчей</span>
            </div>

            {tournament ? (
              <>
                <div className="mt-4 space-y-1.5">
                  {tournament.rounds.map((round) => {
                    const roundMatches = round.matches.filter((match) => !match.isBye)
                    const done = roundMatches.filter(
                      (match) => match.status === 'FINISHED'
                    ).length
                    return (
                      <div
                        key={round.round}
                        className="flex items-center gap-2 border border-white/[0.05] bg-white/[0.015] px-2.5 py-2"
                      >
                        <span className="w-9 font-mono text-[11px] uppercase tracking-[0.14em] text-cyan/80">
                          {round.shortLabel}
                        </span>
                        <span className="flex-1 truncate font-display text-[11px] uppercase tracking-[0.08em] text-slate-400">
                          {round.label}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-slate-400">
                          {done}/{roundMatches.length}
                        </span>
                      </div>
                    )
                  })}
                </div>

                <div className="mt-4 flex items-center gap-2 border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
                  <Trophy className="h-4 w-4 text-amber-300/90" />
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
                      champion
                    </div>
                    <div className="truncate font-display text-[11px] font-bold uppercase tracking-[0.08em] text-slate-300">
                      {tournament.champion?.name || 'ещё не определён'}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="mt-4 border border-dashed border-white/10 px-4 py-5 text-center text-sm text-slate-400">
                Сформируйте сетку из команд, чтобы запустить плей-офф.
              </div>
            )}

            <Link href="/admin/tournament" className="btn-ghost mt-4 w-full">
              <GitBranch className="h-3.5 w-3.5" />
              Открыть турнир
            </Link>
          </div>
        </AdminCard>

        <AdminCard
          title="Последние начисления"
          description="Лента изменений зачёта"
          className="xl:col-span-7"
          action={
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-cyan/75">
              <span className="h-1 w-1 animate-pulse-dot rounded-full bg-cyan" />
              live
            </span>
          }
        >
          {data.recent.length ? (
            <div>
              {data.recent.slice(0, 6).map((event) => {
                const positive = event.amount > 0
                return (
                  <div
                    key={event.id}
                    className="flex items-center gap-3 border-b border-white/[0.04] px-4 py-2.5 last:border-0 sm:px-5"
                  >
                    <span
                      className={cn(
                        'w-10 font-mono text-[12px] font-bold tabular-nums',
                        positive ? 'text-cyan' : 'text-rose-300'
                      )}
                    >
                      {fmtSigned(event.amount)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-display text-[11px] font-bold uppercase tracking-[0.08em] text-slate-300">
                        {event.player?.nickname || event.team?.name || 'LEAGUE'}
                        {event.player && event.team && (
                          <span className="ml-2 font-mono text-[11px] text-slate-400">
                            {event.team.tag}
                          </span>
                        )}
                      </div>
                      <div className="truncate text-xs text-slate-400">{event.reason}</div>
                    </div>
                    <span className="hidden font-mono text-[11px] uppercase tracking-[0.12em] text-slate-400 sm:inline">
                      {fmtDate(event.createdAt, true)}
                    </span>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="px-5 py-10 text-center text-sm text-slate-400">
              Начислений пока нет.
            </div>
          )}
        </AdminCard>

        <div className="space-y-5 xl:col-span-5">
          <AdminCard title="Быстрое начисление" description="Баллы сразу уйдут на экраны">
            <QuickAward
              teams={data.teams.map((team) => ({ id: team.id, label: `${team.name} · ${team.tag}` }))}
              players={quickPlayers}
            />
          </AdminCard>

          <AdminCard title="Формат события">
            <div className="space-y-2 p-4">
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <CalendarDays className="h-3.5 w-3.5 text-cyan/80" />
                {settings.eventDates}
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <Trophy className="h-3.5 w-3.5 text-cyan/80" />
                {settings.prizePool}
              </div>
              <Link
                href="/admin/settings"
                className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.16em] text-cyan/90 hover:text-cyan"
              >
                изменить оформление
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </AdminCard>
        </div>
      </div>
    </>
  )
}
