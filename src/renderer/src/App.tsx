import { useEffect, useState } from 'react'
import { MainView } from './components/MainView'
import { QuickAddView } from './components/QuickAddView'

function isQuickAddRoute(): boolean {
  return window.location.hash.startsWith('#/quick-add') || window.location.hash === '#quick-add'
}

export function App() {
  const [quickAdd, setQuickAdd] = useState<boolean>(() => isQuickAddRoute())

  useEffect(() => {
    const onHashChange = () => setQuickAdd(isQuickAddRoute())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return quickAdd ? <QuickAddView /> : <MainView />
}
