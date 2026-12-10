import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import { isFirebaseConfigured, missingFirebaseEnv } from './firebase/config';
import ConfigErrorPage from './pages/ConfigErrorPage';
import LoginPage from './pages/LoginPage';
import CatalogPage from './pages/CatalogPage';
import SalesPage from './pages/SalesPage';
import ReportsPage from './pages/ReportsPage';
import ExpensesPage from './pages/ExpensesPage';

export default function App() {
  if (!isFirebaseConfigured) return <ConfigErrorPage missing={missingFirebaseEnv} />;

  return (
    <AuthProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/connexion" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route index element={<Navigate to="/ventes" replace />} />
              <Route path="ventes" element={<SalesPage />} />
              <Route path="produits" element={<CatalogPage key="products" products />} />
              <Route path="categories" element={<CatalogPage key="categories" />} />
              <Route path="depenses" element={<ExpensesPage />} />
              <Route path="rapports" element={<ReportsPage />} />
              <Route path="*" element={<Navigate to="/ventes" replace />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
