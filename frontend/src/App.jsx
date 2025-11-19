import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import ErrorBoundary from './components/common/ErrorBoundary';
import MainLayout from './components/layout/MainLayout';

// Auth Pages
import LoginPage from './pages/Auth/LoginPage';
import RegisterPage from './pages/Auth/RegisterPage';

// Main Pages
import DashboardPage from './pages/Dashboard/DashboardPage';
import MarketOverviewPage from './pages/Market/MarketOverviewPage';
import SymbolDetailPage from './pages/Market/SymbolDetailPage';
import StrategyListPage from './pages/Strategy/StrategyListPage';
import StrategyDetailPage from './pages/Strategy/StrategyDetailPage';
import NewOrderPage from './pages/Trading/NewOrderPage';
import OpenPositionsPage from './pages/Trading/OpenPositionsPage';
import HistoryPage from './pages/Trading/HistoryPage';
import AiSignalsPage from './pages/AI/AiSignalsPage';
import AiMetricsPage from './pages/AI/AiMetricsPage';
import AcademyPage from './pages/Education/AcademyPage';

function App() {
  return (
    <ErrorBoundary>
      <ConfigProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <MainLayout>
                      <Navigate to="/dashboard" replace />
                    </MainLayout>
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <MainLayout>
                      <DashboardPage />
                    </MainLayout>
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="/market"
                element={
                  <ProtectedRoute>
                    <MainLayout>
                      <MarketOverviewPage />
                    </MainLayout>
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="/market/:symbol"
                element={
                  <ProtectedRoute>
                    <MainLayout>
                      <SymbolDetailPage />
                    </MainLayout>
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="/strategies"
                element={
                  <ProtectedRoute>
                    <MainLayout>
                      <StrategyListPage />
                    </MainLayout>
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="/strategies/:id"
                element={
                  <ProtectedRoute>
                    <MainLayout>
                      <StrategyDetailPage />
                    </MainLayout>
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="/trading/new"
                element={
                  <ProtectedRoute>
                    <MainLayout>
                      <NewOrderPage />
                    </MainLayout>
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="/trading/open"
                element={
                  <ProtectedRoute>
                    <MainLayout>
                      <OpenPositionsPage />
                    </MainLayout>
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="/trading/history"
                element={
                  <ProtectedRoute>
                    <MainLayout>
                      <HistoryPage />
                    </MainLayout>
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="/ai/signals"
                element={
                  <ProtectedRoute>
                    <MainLayout>
                      <AiSignalsPage />
                    </MainLayout>
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="/ai/metrics"
                element={
                  <ProtectedRoute>
                    <MainLayout>
                      <AiMetricsPage />
                    </MainLayout>
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="/education"
                element={
                  <ProtectedRoute>
                    <MainLayout>
                      <AcademyPage />
                    </MainLayout>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ConfigProvider>
    </ErrorBoundary>
  );
}

export default App;

