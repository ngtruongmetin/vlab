import { createContext } from "react"
import type { LearningModuleFeatures } from "../api/learning"

export const defaultLearningModuleFeatures: LearningModuleFeatures = {
  writingWorkshop: true,
  playground: true,
  knowledgeMaps: true,
}

export type FeatureFlagsValue = {
  features: LearningModuleFeatures
  loading: boolean
  refresh: () => Promise<void>
  updateFeature: (key: keyof LearningModuleFeatures, enabled: boolean) => Promise<LearningModuleFeatures>
}

export const FeatureFlagsContext = createContext<FeatureFlagsValue | null>(null)
