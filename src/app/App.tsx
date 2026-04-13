import { useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AppShell } from './shell/AppShell'
import { useRuntimeStore } from '../features/runtime/runtime.store'
import { HomePage } from '../features/home/pages/HomePage'
import { CreatePageRoute } from '../features/create/pages/CreatePageRoute'
import { ResultsPageRoute } from '../features/results/pages/ResultsPageRoute'
import { LibraryPageRoute } from '../features/library/pages/LibraryPageRoute'
import { SettingsPage } from '../features/settings/pages/SettingsPage'

export default function App() {
  const availabilityState = useRuntimeStore((s) => s.availabilityState)
  const refresh = useRuntimeStore((s) => s.refresh)

  useEffect(() => {
    refresh()
  }, [refresh])

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell availabilityState={availabilityState} />}>
          <Route index element={<HomePage availabilityState={availabilityState} recentProjects={[]} />} />
          <Route path="create" element={<CreatePageRoute availabilityState={availabilityState} />} />
          <Route path="results/:projectId/:jobId" element={<ResultsPageRoute availabilityState={availabilityState} />} />
          <Route path="library" element={<LibraryPageRoute />} />
          <Route path="settings" element={<SettingsPage availabilityState={availabilityState} />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
