import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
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
import TradingInterfacePage from './pages/Trading/TradingInterfacePage';
import BinanceStyleInterface from './pages/Trading/BinanceStyleInterface';
import AiSignalsPage from './pages/AI/AiSignalsPage';
import AiMetricsPage from './pages/AI/AiMetricsPage';
import AcademyPage from './pages/Education/AcademyPage';
import StatisticsPage from './pages/Statistics/StatisticsPage';
import AccountManagementPage from './pages/Account/AccountManagementPage';

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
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
                path="/trading"
                element={
                  <ProtectedRoute>
                    <MainLayout>
                      <Navigate to="/trading/open" replace />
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
                path="/trading/interface"
                element={
                  <ProtectedRoute>
                    <BinanceStyleInterface />
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="/ai"
                element={
                  <ProtectedRoute>
                    <MainLayout>
                      <Navigate to="/ai/signals" replace />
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
              
              <Route
                path="/statistics"
                element={
                  <ProtectedRoute>
                    <MainLayout>
                      <StatisticsPage />
                    </MainLayout>
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="/account"
                element={
                  <ProtectedRoute>
                    <MainLayout>
                      <AccountManagementPage />
                    </MainLayout>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;

