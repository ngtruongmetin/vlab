import { useContext } from "react"
import { FeatureFlagsContext } from "./featureFlagsStore"

export function useFeatureFlags() {
  const value = useContext(FeatureFlagsContext)
  if (!value) throw new Error("useFeatureFlags must be used inside FeatureFlagsProvider")
  return value
}
