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
import { UsersPage } from './pages/UsersPage'
import { IngredientsPage } from './pages/IngredientsPage'
import { NutritionPage } from './pages/NutritionPage'
import { CategoriesPage } from './pages/CategoriesPage'
import { RolesPage } from './pages/RolesPage'
import { ActivityPage } from './pages/ActivityPage'
import { SettingsPage } from './pages/SettingsPage'
import { ReportsPage } from './pages/ReportsPage'
import { RecipeListingPage } from './pages/RecipeListingPage'
import { RecipeCreatePage } from './pages/RecipeCreatePage'
import { RecipeEditPage } from './pages/RecipeEditPage'
import { RecipeDetailsPage } from './pages/RecipeDetailsPage'
import { AuditLogPage } from './pages/AuditLogPage'
import { MfaEnrolPage } from './pages/MfaEnrolPage'

function AppRoutes() {
  const { user, isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return null
  }

  if (!isAuthenticated || !user) {
    return <LoginPage />
  }

  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="customers/*" element={<Navigate to="/users" replace />} />
        <Route path="ingredients" element={<IngredientsPage />} />
        <Route path="nutrition" element={<NutritionPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="roles" element={<RolesPage />} />
        <Route path="activity" element={<ActivityPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="recipes" element={<RecipeListingPage />} />
        <Route path="recipes/create" element={<RecipeCreatePage />} />
        <Route path="recipes/:id/edit" element={<RecipeEditPage />} />
        <Route path="recipes/:id" element={<RecipeDetailsPage />} />
        <Route path="audit-log" element={<AuditLogPage />} />
        <Route path="mfa/enrol" element={<MfaEnrolPage />} />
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
