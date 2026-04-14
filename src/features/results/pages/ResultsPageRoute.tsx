import { useEffect, useMemo, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import type { GenerationJob } from '../../create/create.api'
import { findTemplateLabel } from '../../create/create.constants'
import type { CreationAvailabilityState } from '../../runtime/runtime.types'
import { getJob } from '../results.api'
import type { ResultRecipe, ResultsRouteState } from '../results.types'
import { ResultsPage } from './ResultsPage'

export function ResultsPageRoute({
  availabilityState,
}: {
  availabilityState: CreationAvailabilityState
}) {
  const { projectId, jobId } = useParams<{ projectId: string; jobId: string }>()
  const location = useLocation()
  const routeState = (location.state as ResultsRouteState | null) ?? null
  const [job, setJob] = useState<GenerationJob | null>(routeState?.initialJob ?? null)

  useEffect(() => {
    let cancelled = false

    if (!jobId || routeState?.initialJob) {
      return () => {
        cancelled = true
      }
    }

    getJob(jobId)
      .then((nextJob) => {
        if (!cancelled) {
          setJob(nextJob)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setJob(null)
        }
      })

    return () => {
      cancelled = true
    }
  }, [jobId, routeState?.initialJob])

  const recipe = useMemo<ResultRecipe>(() => {
    if (routeState?.recipe) {
      return routeState.recipe
    }

    const taskType = job?.request.task_type ?? ''

    return {
      sourceSummary:
        taskType === 'remix'
          ? '来自上传音频'
          : taskType === 'text'
            ? '从文字开始'
            : projectId
              ? `项目 ${projectId.slice(0, 8)}`
              : '当前项目',
      templateLabel: job?.request.style_template
        ? findTemplateLabel(job.request.style_template)
        : '等待模板信息',
      intentText: job?.request.intent_text ?? '等待任务说明',
      outputModeLabel: '预览版',
      qualityTierLabel: '平衡',
    }
  }, [job?.request.intent_text, job?.request.style_template, projectId, routeState?.recipe])

  return (
    <ResultsPage
      availabilityState={availabilityState}
      job={job}
      recipe={recipe}
      projectId={projectId}
      jobId={jobId}
    />
  )
}
