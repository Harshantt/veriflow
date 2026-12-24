'use client'

import { AuthGate } from '@/components/AuthGate'
import { ApplicationsView } from '@/components/ApplicationsView'

export default function ApplicationsPage() {
  return (
    <AuthGate>
      <ApplicationsView />
    </AuthGate>
  )
}
