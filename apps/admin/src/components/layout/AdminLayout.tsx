import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'

export function AdminLayout() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#fdf8f3] via-white to-[#f3f8f2]">
      <Sidebar />
      <div className="ml-64 p-6 print:ml-0 print:p-0">
        <Outlet />
      </div>
    </div>
  )
}
