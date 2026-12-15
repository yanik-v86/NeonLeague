export type TournamentStatusValue = 'DRAFT' | 'LIVE' | 'FINISHED'
export type MatchStatusValue = 'SCHEDULED' | 'LIVE' | 'FINISHED'
export type SeasonStatusValue = 'DRAFT' | 'LIVE' | 'FINISHED'

export type GameSummary = {
  id: string
  name: string
  shortName: string | null
  slug: string
  description: string | null
  logoUrl: string | null
  coverUrl: string | null
  accentColor: string
  isActive: boolean
  sortOrder: number
  tournaments?: number
}

export type SeasonSummary = {
  id: string
  number: number
  name: string
  description: string | null
  status: SeasonStatusValue
  startsAt: string | null
  endsAt: string | null
  isCurrent: boolean
  /** Number of games configured for the season. */
  games?: number
  /** Games played within the season; empty means "all games". */
  gameIds?: string[]
  tournaments?: number
}

export type ScopeSelection = {
  season: SeasonSummary | null
  game: GameSummary | null
  seasons: SeasonSummary[]
  games: GameSummary[]
}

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
  captainPlayerId: string | null
  total: number
  gain: number
  rank: number
  previousRank: number | null
  playerCount: number
  players: (PlayerRef & { isActive: boolean; points: number })[]
  games: GameSummary[]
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
  game: { id: string; name: string; shortName: string | null; accentColor: string } | null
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
  scope: ScopeSelection
  tournament: {
    id: string
    name: string
    status: TournamentStatusValue
    prizePool: string | null
    champion: TeamRef | null
  } | null
  updatedAt: string
}

export type SideDrawEntryView = {
  mapNumber: number
  sideA: 'CT' | 'T'
  sideB: 'CT' | 'T'
}

export type MatchMapView = {
  mapNumber: number
  mapName: string | null
  scoreA: number
  scoreB: number
  sideA: string | null
  sideB: string | null
}

export type MatchPlayerStatView = {
  mapNumber: number
  playerId: string
  nickname: string
  teamId: string
  kills: number
  deaths: number
  assists: number
  mvp: number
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
  startedAt: string | null
  finishedAt: string | null
  lastSeenAt: string | null
  apiClient: { id: string; name: string } | null
  sideDraw: SideDrawEntryView[] | null
  maps: MatchMapView[]
  playerStats: MatchPlayerStatView[]
  teamA: TeamRef | null
  teamB: TeamRef | null
}

export type BracketRound = {
  round: number
  label: string
  shortLabel: string
  matches: MatchView[]
}

export type TournamentEntryView = {
  teamId: string
  seed: number
}

export type TournamentData = {
  id: string
  name: string
  subtitle: string | null
  prizePool: string | null
  status: TournamentStatusValue
  bracketSize: number
  winPoints: number
  apiEnabled: boolean
  championPoints: number
  playerWinPoints: number
  playerKillPoints: number
  playerAssistPoints: number
  playerDeathPoints: number
  playerMvpPoints: number
  bestOfByDepth: string
  totalRounds: number
  rounds: BracketRound[]
  entries: TournamentEntryView[]
  champion: TeamRef | null
  finishedAt: string | null
  game: GameSummary | null
  season: SeasonSummary | null
  updatedAt: string
}

export type TournamentPageData = {
  tournament: TournamentData | null
  scope: ScopeSelection
}

export type TeamProfile = TeamStanding
