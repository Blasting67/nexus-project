import type React from 'react'
import { AmmSwapLab, ImpermanentLossLab } from './AmmLabs'
import { AprApyLab, HealthFactorLab } from './LendingLabs'
import { PendleLab, StakingStackLab } from './StakingLabs'

export const LESSON_LABS: Record<string, React.FC[]> = {
  '6.1': [AmmSwapLab, ImpermanentLossLab],
  '6.2': [HealthFactorLab, AprApyLab],
  '6.3': [StakingStackLab, PendleLab],
}
