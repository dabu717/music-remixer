import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AppShell } from './shell/AppShell'
import { useRuntimeStore } from '../features/runtime/runtime.store'
import { HomePage } from '../features/home/pages/HomePage'
import { CreatePage } from '../features/create/pages/CreatePage'
import { ResultsPage } from '../features/results/pages/ResultsPage'
import { LibraryPage } from '../features/library/pages/LibraryPage'
import { SettingsPage } from '../features/settings/pages/SettingsPage'

export default function App() {
  const availabilityState = useRuntimeStore((s) => s.availabilityState)

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell availabilityState={availabilityState} />}>
          <Route index element={<HomePage availabilityState={availabilityState} recentProjects={[]} />} />
          <Route path="create" element={<CreatePage availabilityState={availabilityState} entryMode="text" />} />
          <Route path="results/:projectId/:jobId" element={<ResultsPage availabilityState={availabilityState} variants={[]} />} />
          <Route path="library" element={<LibraryPage items={[]} />} />
          <Route path="settings" element={<SettingsPage availabilityState={availabilityState} />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
