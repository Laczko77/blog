import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { PostDetailPage } from './pages/PostDetailPage';
import { RegisterPage } from './pages/RegisterPage';
import { AdminPostsPage } from './pages/admin/AdminPostsPage';
import { CommentModerationPage } from './pages/admin/CommentModerationPage';
import { PostFormPage } from './pages/admin/PostFormPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col bg-[#FAF9F5] text-[#18181B]">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/posts/:slug" element={<PostDetailPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/admin/posts" element={<AdminPostsPage />} />
                <Route path="/admin/posts/new" element={<PostFormPage />} />
                <Route path="/admin/posts/:id/edit" element={<PostFormPage />} />
              </Route>

              <Route element={<ProtectedRoute requireAdmin />}>
                <Route path="/admin/comments" element={<CommentModerationPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <footer className="border-t border-[#E4E0D8] py-8">
            <div className="mx-auto flex max-w-5xl items-center justify-between px-4 text-xs text-[#6B665E] sm:px-6">
              <span className="font-serif text-sm text-[#18181B]">Jegyzetek.</span>
              <span className="font-mono">Laravel API · React</span>
            </div>
          </footer>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
