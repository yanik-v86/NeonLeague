export type TournamentStatusValue = 'DRAFT' | 'LIVE' | 'FINISHED'
export type MatchStatusValue = 'SCHEDULED' | 'LIVE' | 'FINISHED'

export type TeamRef = {
  id: string
  name: string
  tag: string
  logoUrl: string | null
  accentColor: string
}

export type PlayerRef = {
  id: string
  nickname: string
  fullName: string | null
  role: string | null
  photoUrl: string | null
}

export type TeamStanding = {
  id: string
  name: string
  tag: string
  city: string | null
  motto: string | null
  description: string | null
  logoUrl: string | null
  coverUrl: string | null
  accentColor: string
  captain: string | null
  total: number
  gain: number
  rank: number
  previousRank: number | null
  playerCount: number
  players: (PlayerRef & { isActive: boolean; points: number })[]
  lastEventAt: string | null
}

export type PlayerStanding = {
  id: string
  nickname: string
  fullName: string | null
  role: string | null
  country: string | null
  photoUrl: string | null
  total: number
  gain: number
  rank: number
  team: TeamRef | null
  lastEventAt: string | null
}

export type PointEventView = {
  id: string
  amount: number
  reason: string | null
  category: string
  createdAt: string
  team: TeamRef | null
  player: PlayerRef | null
}

export type LeaderboardData = {
  teams: TeamStanding[]
  players: PlayerStanding[]
  recent: PointEventView[]
  stats: {
    teams: number
    players: number
    matches: number
    finishedMatches: number
    pointsAwarded: number
    topTeamScore: number
  }
  tournament: {
    id: string
    name: string
    status: TournamentStatusValue
    champion: TeamRef | null
  } | null
  updatedAt: string
}

export type MatchView = {
  id: string
  round: number
  slot: number
  status: MatchStatusValue
  isBye: boolean
  bestOf: number
  scoreA: number | null
  scoreB: number | null
  winnerId: string | null
  scheduledAt: string | null
  teamA: TeamRef | null
  teamB: TeamRef | null
}

export type BracketRound = {
  round: number
  label: string
  shortLabel: string
  matches: MatchView[]
}

export type TournamentData = {
  id: string
  name: string
  subtitle: string | null
  status: TournamentStatusValue
  bracketSize: number
  winPoints: number
  bestOfByDepth: string
  totalRounds: number
  rounds: BracketRound[]
  champion: TeamRef | null
  finishedAt: string | null
  updatedAt: string
}

export type TeamProfile = TeamStanding
