import { useCallback, type ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom'
import { AppStateProvider } from './context/AppStateContext'
import { AuthProvider } from './context/AuthProvider'
import { CookingFlowProvider } from './context/CookingFlowContext'
import { ToastProvider } from './context/ToastProvider'
import { GuestRoute } from './components/auth/GuestRoute'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { CookingGuidanceScreen } from './pages/cooking/CookingGuidanceScreen'
import { CookingInstructionsScreen } from './pages/cooking/CookingInstructionsScreen'
import { OnboardingScreen } from './pages/onboarding/OnboardingScreen'
import { SplashScreen } from './pages/SplashScreen'
import { LoginScreen } from './pages/auth/LoginScreen'
import { RegisterScreen } from './pages/auth/RegisterScreen'
import { ForgotPasswordScreen } from './pages/auth/ForgotPasswordScreen'
import { ResetPasswordScreen } from './pages/auth/ResetPasswordScreen'
import { VerifyEmailLinkScreen } from './pages/auth/VerifyEmailLinkScreen'
import { VerifyEmailNoticeScreen } from './pages/auth/VerifyEmailNoticeScreen'
import { HomeScreen } from './pages/home/HomeScreen'
import { CameraScreen } from './pages/ingredients/CameraScreen'
import { UploadImageScreen } from './pages/ingredients/UploadImageScreen'
import { IngredientRecognitionScreen } from './pages/ingredients/IngredientRecognitionScreen'
import { IngredientQuantitiesScreen } from './pages/ingredients/IngredientQuantitiesScreen'
import { ServingSizeScreen } from './pages/ingredients/ServingSizeScreen'
import { RecipeRecommendationsScreen } from './pages/recipes/RecipeRecommendationsScreen'
import { RecipeDetailsScreen } from './pages/recipes/RecipeDetailsScreen'
import { SavedRecipesScreen } from './pages/recipes/SavedRecipesScreen'
import { SearchScreen } from './pages/recipes/SearchScreen'
import { HistoryScreen } from './pages/history/HistoryScreen'
import { ProfileScreen } from './pages/profile/ProfileScreen'
import { CookingPreferencesScreen } from './pages/preferences/CookingPreferencesScreen'
import { SettingsScreen } from './pages/settings/SettingsScreen'
import { AboutScreen } from './pages/about/AboutScreen'
import { useRecipe } from './hooks/queries'
import { useRecipeViewRecorder } from './hooks/useRecipeViewRecorder'
import { queryClient as defaultQueryClient } from './lib/queryClient'
import type { QueryClient } from '@tanstack/react-query'

function SplashRoute() {
  const navigate = useNavigate()
  const onComplete = useCallback(
    () => navigate('/onboarding', { replace: true }),
    [navigate],
  )

  return <SplashScreen onComplete={onComplete} />
}

function OnboardingRoute() {
  const navigate = useNavigate()
  const onComplete = useCallback(
    () => navigate('/login', { replace: true }),
    [navigate],
  )

  return <OnboardingScreen onComplete={onComplete} />
}

function IngredientRecognitionRoute() {
  const location = useLocation()

  return <IngredientRecognitionScreen key={location.key} />
}

/** Records a recipe view in the customer's history once the recipe loads. */
function RecipeViewRoute({ children }: { children: ReactNode }) {
  const { recipeId } = useParams()
  const recipeQuery = useRecipe(recipeId)
  useRecipeViewRecorder(
    recipeId,
    recipeQuery.isSuccess ? recipeQuery.data.id : undefined,
  )

  return <>{children}</>
}

function guest(element: ReactNode) {
  return <GuestRoute>{element}</GuestRoute>
}

function protectedRoute(element: ReactNode) {
  return <ProtectedRoute>{element}</ProtectedRoute>
}

function AppRouteViews() {
  return (
    <Routes>
      <Route element={<SplashRoute />} path="/" />
      <Route element={<OnboardingRoute />} path="/onboarding" />
      <Route element={guest(<LoginScreen />)} path="/login" />
      <Route element={guest(<RegisterScreen />)} path="/register" />
      <Route element={guest(<ForgotPasswordScreen />)} path="/forgot-password" />
      {/* Not guest-only: Profile can email a reset link to a signed-in
          customer, who must be able to open it without being redirected. */}
      <Route element={<ResetPasswordScreen />} path="/reset-password" />
      <Route element={<VerifyEmailNoticeScreen />} path="/verify-email" />
      <Route element={<VerifyEmailLinkScreen />} path="/verify-email/:id/:hash" />
      <Route element={<HomeScreen />} path="/home" />

      <Route element={<CameraScreen />} path="/ingredients/camera" />
      <Route element={<UploadImageScreen />} path="/ingredients/upload" />
      <Route
        element={<IngredientRecognitionRoute />}
        path="/ingredients/recognition"
      />
      <Route
        element={<IngredientQuantitiesScreen />}
        path="/ingredients/quantities"
      />
      <Route element={<ServingSizeScreen />} path="/ingredients/serving-size" />

      <Route
        element={<RecipeRecommendationsScreen />}
        path="/recipes/recommendations"
      />
      <Route
        element={
          <RecipeViewRoute>
            <RecipeDetailsScreen />
          </RecipeViewRoute>
        }
        path="/recipes/:recipeId"
      />
      <Route
        element={
          <RecipeViewRoute>
            <CookingGuidanceScreen />
          </RecipeViewRoute>
        }
        path="/cooking/:recipeId/guidance"
      />
      <Route
        element={<CookingInstructionsScreen />}
        path="/cooking/:recipeId"
      />

      <Route element={<SearchScreen />} path="/search" />
      <Route element={protectedRoute(<SavedRecipesScreen />)} path="/saved" />
      <Route element={protectedRoute(<ProfileScreen />)} path="/profile" />
      <Route element={protectedRoute(<HistoryScreen />)} path="/history" />
      <Route
        element={protectedRoute(<CookingPreferencesScreen />)}
        path="/preferences"
      />
      <Route element={protectedRoute(<SettingsScreen />)} path="/settings" />
      <Route element={<AboutScreen />} path="/about" />

      <Route element={<Navigate replace to="/" />} path="*" />
    </Routes>
  )
}

export function AppRoutes({
  queryClient = defaultQueryClient,
}: {
  queryClient?: QueryClient
}) {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <CookingFlowProvider>
            <AppStateProvider>
              <AppRouteViews />
            </AppStateProvider>
          </CookingFlowProvider>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

export default App
