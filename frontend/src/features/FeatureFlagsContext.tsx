import { useCallback, useEffect, useState, type ReactNode } from "react"
import { learningApi, type LearningModuleFeatures } from "../api/learning"
import { defaultLearningModuleFeatures, FeatureFlagsContext } from "./featureFlagsStore"

export function FeatureFlagsProvider({ children }: { children: ReactNode }) {
  const [features, setFeatures] = useState(defaultLearningModuleFeatures)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      const result = await learningApi.moduleFeatures()
      setFeatures(result.features)
    } catch {
      setFeatures(defaultLearningModuleFeatures)
    } finally {
      setLoading(false)
    }
  }, [])

  const updateFeature = useCallback(async (key: keyof LearningModuleFeatures, enabled: boolean) => {
    const result = await learningApi.updateModuleFeature(key, enabled)
    setFeatures(result.features)
    return result.features
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  return <FeatureFlagsContext.Provider value={{ features, loading, refresh, updateFeature }}>{children}</FeatureFlagsContext.Provider>
}
