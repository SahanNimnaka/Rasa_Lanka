import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from './lib/queryClient'
import { AuthProvider } from './context/AuthProvider'
import { useAuth } from './context/authContext'
import { AdminLayout } from './components/layout/AdminLayout'
import { LoginPage } from './pages/LoginPage'
import { DashboardPage } from './pages/DashboardPage'
import { CustomerListingPage } from './pages/CustomerListingPage'
import { CustomerDetailsPage } from './pages/CustomerDetailsPage'
import { RecipeListingPage } from './pages/RecipeListingPage'
import { RecipeCreatePage } from './pages/RecipeCreatePage'
import { RecipeEditPage } from './pages/RecipeEditPage'
import { RecipeDetailsPage } from './pages/RecipeDetailsPage'

function AppRoutes() {
  const { user, isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return null
  }

  if (!isAuthenticated || !user) {
    return <LoginPage />
  }

  const isAdmin =
    user.role === 'super_admin' ||
    user.role === 'content_admin' ||
    user.role === 'support_admin'

  if (!isAdmin) {
    return <Navigate to="/" replace />
  }

  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="customers" element={<CustomerListingPage />} />
        <Route path="customers/:id" element={<CustomerDetailsPage />} />
        <Route path="recipes" element={<RecipeListingPage />} />
        <Route path="recipes/create" element={<RecipeCreatePage />} />
        <Route path="recipes/:id/edit" element={<RecipeEditPage />} />
        <Route path="recipes/:id" element={<RecipeDetailsPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  )
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}
