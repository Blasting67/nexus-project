import type { QuizProgress } from '../data/quiz/quizTypes'

export interface Category {
  id: string
  name: string
  icon: string
  desc: string
}

export interface DiagnosticQuestion {
  type: 'mcq' | 'tf' | 'scenario' | 'order'
  q: string
  options?: string[]
  correct?: number | boolean
  correctOrder?: number[]
}

export interface DiagnosticResult {
  category: string
  knowledge: number
  decisionMaking: number
  analyticalThinking: number
  level: 'Principiante' | 'Intermedio' | 'Avanzado'
  date?: number
  score?: number
  total?: number
  unknown?: number
  topics?: { topic: number; correct: number; total: number }[]
  startLesson?: number
  profile?: string
}

export interface Achievement {
  id: string
  name: string
  icon: string
  desc: string
  unlockedAt?: number
}

export interface Mission {
  text: string
  xp: number
  coins: number
}

export interface CommunityPost {
  id: string
  user: string
  category: string
  text: string
  reactions: number
  createdAt: number
}

export interface UserActivity {
  text: string
  date: number
}

export interface UserProfile {
  id?: number
  name: string
  username: string
  email: string
  isGuest?: boolean
  createdAt: number
  onboardingCompleted: boolean
  diagnosticoCompleted: boolean
  interests: string[]
  goal: string
  bio?: string
  featuredAchievement?: string | null
  level: number
  levelLabel: string
  xp: number
  xpToNext: number
  coins: number
  streak: number
  lastActiveDate: string | null
  _lastMissionDate?: string | null
  achievements: string[]
  diagnostico: DiagnosticResult | null
  theme: string
  accentColor: string
  avatar: string | null
  cover: string | null
  widgets: Record<string, boolean>
  publicProfile: Record<string, boolean>
  activity: UserActivity[]
  moduleProgress: Record<string, number[]>
  learningStyle?: string
  lessonSurveys?: Record<string, Record<number, { clarity?: number | null; nextStep?: string; completedAt?: number }>>
  quizProgress?: QuizProgress
  _demoPassword?: string
}

export interface MentorMessage {
  id: string
  from: 'user' | 'bot'
  text: string
  timestamp: number
}
