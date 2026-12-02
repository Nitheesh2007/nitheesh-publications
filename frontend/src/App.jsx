import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { ThemeProvider } from './context/ThemeContext';
import PublicLayout from './layouts/PublicLayout';
import AdminLayout from './layouts/AdminLayout';
import HomePage from './pages/HomePage';
import BooksPage from './pages/BooksPage';
import BookDetailPage from './pages/BookDetailPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import TermsPage from './pages/TermsPage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import AdminLoginPage from './pages/AdminLoginPage';
import ReaderDashboardPage from './pages/ReaderDashboardPage';
import AdminOverviewPage from './pages/admin/AdminOverviewPage';
import AdminBooksPage from './pages/admin/AdminBooksPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminCeremonyPage from './pages/admin/AdminCeremonyPage';
import AdminLaunchingCeremonyPage from './pages/admin/AdminLaunchingCeremonyPage';
import AdminReadersPage from './pages/admin/AdminReadersPage';
import AdminReviewsPage from './pages/admin/AdminReviewsPage';
import AdminEnquiriesPage from './pages/admin/AdminEnquiriesPage';
import AdminStatisticsPage from './pages/admin/AdminStatisticsPage';
import { RequireAdmin, RequireReader } from './routes/ProtectedRoute';

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/books" element={<BooksPage />} />
                <Route path="/books/:id" element={<BookDetailPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route
                  path="/reader/dashboard"
                  element={
                    <RequireReader>
                      <ReaderDashboardPage />
                    </RequireReader>
                  }
                />
              </Route>

              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route
                path="/admin"
                element={
                  <RequireAdmin>
                    <AdminLayout />
                  </RequireAdmin>
                }
              >
                <Route index element={<AdminOverviewPage />} />
                <Route path="books" element={<AdminBooksPage />} />
                <Route path="categories" element={<AdminCategoriesPage />} />
                <Route path="ceremony" element={<AdminCeremonyPage />} />
                <Route path="launching-ceremony" element={<AdminLaunchingCeremonyPage />} />
                <Route path="readers" element={<AdminReadersPage />} />
                <Route path="reviews" element={<AdminReviewsPage />} />
                <Route path="enquiries" element={<AdminEnquiriesPage />} />
                <Route path="statistics" element={<AdminStatisticsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
