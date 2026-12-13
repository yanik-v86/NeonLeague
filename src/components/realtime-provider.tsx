'use client'

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from 'react'
import { io } from 'socket.io-client'
import { useSWRConfig } from 'swr'
import { cn } from '@/lib/utils'

type Status = 'connecting' | 'online' | 'offline'

type RealtimeContextValue = {
  status: Status
  lastEventAt: string | null
}

const RealtimeContext = createContext<RealtimeContextValue>({
  status: 'connecting',
  lastEventAt: null
})

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { mutate } = useSWRConfig()
  const [status, setStatus] = useState<Status>('connecting')
  const [lastEventAt, setLastEventAt] = useState<string | null>(null)

  useEffect(() => {
    const socket = io({
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      reconnectionDelay: 1200,
      reconnectionDelayMax: 6000
    })

    const onConnect = () => setStatus('online')
    const onDisconnect = () => setStatus('offline')
    const onError = () => setStatus('offline')
    const onUpdate = (payload: { at?: string }) => {
      setLastEventAt(payload?.at || new Date().toISOString())
      setStatus('online')
      void mutate(() => true, undefined, { revalidate: true })
    }

    socket.on('connect', onConnect)
    socket.on('disconnect', onDisconnect)
    socket.on('connect_error', onError)
    socket.on('neon:update', onUpdate)
    socket.on('neon:connected', () => setStatus('online'))

    return () => {
      socket.off('connect', onConnect)
      socket.off('disconnect', onDisconnect)
      socket.off('connect_error', onError)
      socket.off('neon:update', onUpdate)
      socket.disconnect()
    }
  }, [mutate])

  const value = useMemo(() => ({ status, lastEventAt }), [status, lastEventAt])

  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>
}

export function useRealtime() {
  return useContext(RealtimeContext)
}

export function LiveBadge({
  className,
  showLabel = true
}: {
  className?: string
  showLabel?: boolean
}) {
  const { status } = useRealtime()
  const online = status === 'online'
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.22em]',
        online ? 'text-cyan' : status === 'connecting' ? 'text-amber-300' : 'text-rose-300',
        className
      )}
      title={online ? 'Соединение с сервером установлено' : 'Переподключение…'}
    >
      <span
        className={cn(
          'inline-block h-1.5 w-1.5 rounded-full',
          online ? 'animate-pulse-dot bg-cyan' : status === 'connecting' ? 'bg-amber-300' : 'bg-rose-400'
        )}
      />
      {showLabel && (online ? 'LIVE' : status === 'connecting' ? 'SYNC' : 'OFFLINE')}
    </span>
  )
}
