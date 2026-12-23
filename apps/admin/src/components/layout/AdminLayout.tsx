import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

export function AdminLayout() {
  return (
    <div className="min-h-screen bg-canvas">
      <Sidebar />
      <div className="ml-64 print:ml-0">
        <Topbar />
        <main className="mx-auto max-w-[1400px] p-6 print:p-0">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
