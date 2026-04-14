import { useCallback, useEffect, useState } from 'react'
import {
  fetchOnboardingInstallProgress,
  fetchModelBundles,
  inspectMachine,
  pickInstallDirectory,
  previewInstallPlan,
  startOnboardingInstall,
} from '../onboarding.api'
import { OnboardingPage } from './OnboardingPage'
import { useOnboardingStore } from '../onboarding.store'
import type {
  DownloadSource,
  InstallPlanRequest,
  ModelBundleId,
  OnboardingSnapshot,
} from '../onboarding.types'

const DEFAULT_DOWNLOAD_SOURCE: DownloadSource = 'modelscope'

const detectingSnapshot: OnboardingSnapshot = {
  completed: false,
  phase: 'detecting',
  inspection: null,
  bundles: [],
  installPlan: null,
  progress: null,
}

export function OnboardingRoute() {
  const storeErrorMessage = useOnboardingStore((state) => state.errorMessage)
  const refresh = useOnboardingStore((state) => state.refresh)
  const [snapshot, setSnapshot] = useState<OnboardingSnapshot | undefined>()
  const [errorMessage, setErrorMessage] = useState<string | null>(storeErrorMessage)
  const [request, setRequest] = useState<InstallPlanRequest | null>(null)
  const [isBrowsingDirectory, setIsBrowsingDirectory] = useState(false)

  const inspectAndPlan = useCallback(async () => {
    setErrorMessage(null)
    setSnapshot(detectingSnapshot)

    try {
      const [inspection, bundles] = await Promise.all([inspectMachine(), fetchModelBundles()])
      const nextRequest: InstallPlanRequest = {
        selectedDiskId: inspection.recommendedDiskId,
        customRootPath: null,
        bundleId: inspection.recommendedBundleId,
        downloadSource: DEFAULT_DOWNLOAD_SOURCE,
      }
      const installPlan = await previewInstallPlan(inspection, nextRequest)

      setRequest(nextRequest)
      setSnapshot({
        completed: false,
        phase: 'reviewing_machine',
        inspection,
        bundles,
        installPlan,
        progress: null,
      })
    } catch (error) {
      setSnapshot(undefined)
      setErrorMessage(normalizeError(error))
    }
  }, [])

  const updateInstallPlan = useCallback(
    async (patch: Partial<InstallPlanRequest>) => {
      if (!snapshot?.inspection || !request) {
        return
      }

      const nextRequest: InstallPlanRequest = {
        ...request,
        ...patch,
      }

      try {
        const installPlan = await previewInstallPlan(snapshot.inspection, nextRequest)
        setRequest(nextRequest)
        setSnapshot({
          ...snapshot,
          phase: 'configuring_install',
          installPlan,
        })
        setErrorMessage(null)
      } catch (error) {
        setErrorMessage(normalizeError(error))
      }
    },
    [request, snapshot]
  )

  useEffect(() => {
    if (storeErrorMessage) {
      setErrorMessage(storeErrorMessage)
      return
    }

    void inspectAndPlan()
  }, [inspectAndPlan, storeErrorMessage])

  useEffect(() => {
    if (snapshot?.phase !== 'installing') {
      return undefined
    }

    const timer = window.setInterval(() => {
      void (async () => {
        try {
          const progress = await fetchOnboardingInstallProgress()
          setSnapshot((current) =>
            current
              ? {
                  ...current,
                  phase: 'installing',
                  progress,
                }
              : current
          )

          if (progress.progressPercent >= 100 && !progress.errorMessage) {
            await refresh()
          }
        } catch (error) {
          setErrorMessage(normalizeError(error))
        }
      })()
    }, 1000)

    return () => {
      window.clearInterval(timer)
    }
  }, [refresh, snapshot?.phase])

  return (
    <OnboardingPage
      snapshot={snapshot}
      errorMessage={errorMessage}
      onRetry={() =>
        void (async () => {
          await refresh()
          if (useOnboardingStore.getState().errorMessage) {
            setErrorMessage(useOnboardingStore.getState().errorMessage)
            return
          }
          await inspectAndPlan()
        })()
      }
      onContinue={() =>
        setSnapshot((current) =>
          current
            ? {
                ...current,
                phase: 'configuring_install',
              }
            : current
        )
      }
      onRescan={() => void inspectAndPlan()}
      onBack={() =>
        setSnapshot((current) =>
          current
            ? {
                ...current,
                phase: 'reviewing_machine',
              }
            : current
        )
      }
      onSelectBundle={(bundleId: ModelBundleId) =>
        void updateInstallPlan({
          bundleId,
        })
      }
      onSelectDownloadSource={(downloadSource: DownloadSource) =>
        void updateInstallPlan({
          downloadSource,
        })
      }
      onSelectDisk={(diskId) =>
        void updateInstallPlan({
          selectedDiskId: diskId,
          customRootPath: null,
        })
      }
      isBrowsingDirectory={isBrowsingDirectory}
      onBrowseDirectory={() =>
        void (async () => {
          setIsBrowsingDirectory(true)

          try {
            const selectedPath = await pickInstallDirectory(snapshot?.installPlan?.rootPath ?? null)
            if (!selectedPath) {
              return
            }

            await updateInstallPlan({
              customRootPath: selectedPath,
            })
          } catch (error) {
            setErrorMessage(normalizeError(error))
          } finally {
            setIsBrowsingDirectory(false)
          }
        })()
      }
      onStartInstall={() =>
        void (async () => {
          if (!snapshot?.installPlan) {
            return
          }

          try {
            await startOnboardingInstall(snapshot.installPlan)
            const progress = await fetchOnboardingInstallProgress()
            setSnapshot((current) =>
              current
                ? {
                    ...current,
                    phase: 'installing',
                    progress,
                  }
                : current
            )
            setErrorMessage(null)
          } catch (error) {
            setErrorMessage(normalizeError(error))
          }
        })()
      }
    />
  )
}

function normalizeError(error: unknown) {
  return error instanceof Error ? error.message : '初始化失败，请稍后重试。'
}
