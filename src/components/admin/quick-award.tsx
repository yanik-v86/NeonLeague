'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Loader2, Plus, Zap } from 'lucide-react'

type Option = { id: string; label: string }

export function QuickAward({
  teams,
  players
}: {
  teams: Option[]
  players: Option[]
}) {
  const router = useRouter()
  const [target, setTarget] = useState(
    teams[0] ? `team:${teams[0].id}` : players[0] ? `player:${players[0].id}` : ''
  )
  const [amount, setAmount] = useState('10')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(
    null
  )

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!target) {
      setMessage({ type: 'error', text: 'Сначала создайте команду или игрока' })
      return
    }
    const [targetType, targetId] = target.split(':')
    const value = Number(amount)
    if (!Number.isFinite(value) || value === 0) {
      setMessage({ type: 'error', text: 'Укажите ненулевое количество баллов' })
      return
    }
    setLoading(true)
    setMessage(null)
    try {
      const response = await fetch('/api/admin/points', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetType,
          targetId,
          amount: Math.trunc(value),
          category: 'AWARD',
          reason: 'Быстрое начисление'
        })
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setMessage({ type: 'error', text: data.error || 'Не удалось начислить баллы' })
        return
      }
      setMessage({ type: 'ok', text: 'Баллы начислены и отправлены на экраны' })
      setAmount('10')
      router.refresh()
    } catch {
      setMessage({ type: 'error', text: 'Сервер недоступен' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 p-4">
      <div>
        <label className="label">Кому начислить</label>
        <select
          className="select text-xs"
          value={target}
          onChange={(event) => setTarget(event.target.value)}
        >
          {teams.length > 0 && (
            <optgroup label="Команды">
              {teams.map((team) => (
                <option key={team.id} value={`team:${team.id}`}>
                  {team.label}
                </option>
              ))}
            </optgroup>
          )}
          {players.length > 0 && (
            <optgroup label="Игроки">
              {players.map((player) => (
                <option key={player.id} value={`player:${player.id}`}>
                  {player.label}
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </div>
      <div>
        <label className="label">Баллы</label>
        <div className="flex gap-2">
          <input
            className="input w-24 font-mono"
            type="number"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            step={1}
          />
          <div className="flex flex-1 gap-1.5">
            {[5, 10, 25].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setAmount(String(value))}
                className="flex-1 border border-white/10 bg-white/[0.02] font-mono text-[11px] text-slate-400 transition hover:border-cyan/30 hover:text-cyan"
              >
                +{value}
              </button>
            ))}
          </div>
        </div>
      </div>

      {message && (
        <div
          className={
            'border px-3 py-2 text-xs ' +
            (message.type === 'ok'
              ? 'border-cyan/25 bg-cyan/[0.06] text-cyan'
              : 'border-rose-500/30 bg-rose-500/[0.06] text-rose-300')
          }
        >
          {message.text}
        </div>
      )}

      <button type="submit" className="btn-primary w-full" disabled={loading}>
        {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />}
        {loading ? 'Начисление…' : 'Начислить баллы'}
      </button>
      <p className="text-center font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
        <Plus className="mr-1 inline h-2.5 w-2.5" />
        результат появится на экране мгновенно
      </p>
    </form>
  )
}
