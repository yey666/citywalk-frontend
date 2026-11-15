import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { PlanProvider } from './context/PlanContext'
import GlobePage from './pages/GlobePage'
import CityDetailPage from './pages/CityDetailPage'
import RouteDetailPage from './pages/RouteDetailPage'
import ProfilePage from './pages/ProfilePage'
import PrintPage from './pages/PrintPage'
import LoginPage from './pages/LoginPage'
import CommunityPage from './pages/CommunityPage'
import CommunityDetailPage from './pages/CommunityDetailPage'
import CommunityNewPage from './pages/CommunityNewPage'
import H5TripPage from './pages/H5TripPage'

function RequireAuth({ children }) {
  const { user } = useAuth()
  if (!user) {
    return <Navigate to="/login" replace />
  }
  return children
}

export default function App() {
  return (
    <AuthProvider>
      <PlanProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<RequireAuth><GlobePage /></RequireAuth>} />
          <Route path="/city/:id" element={<RequireAuth><CityDetailPage /></RequireAuth>} />
          <Route path="/route/:id" element={<RequireAuth><RouteDetailPage /></RequireAuth>} />
          <Route path="/profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
          <Route path="/community" element={<RequireAuth><CommunityPage /></RequireAuth>} />
          <Route path="/community/new" element={<RequireAuth><CommunityNewPage /></RequireAuth>} />
          <Route path="/community/:id" element={<RequireAuth><CommunityDetailPage /></RequireAuth>} />
          <Route path="/print/:id" element={<PrintPage />} />
          <Route path="/h5/trip/:routeId" element={<H5TripPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </PlanProvider>
    </AuthProvider>
  )
}
