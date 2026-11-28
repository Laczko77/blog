import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { ValidationErrors } from '../types/blog';
import { extractApiError } from '../utils/errors';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setFieldErrors({});

    try {
      await login(email, password);
      navigate('/admin/posts');
    } catch (err) {
      const parsed = extractApiError(err);
      setError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm px-4 py-14">
      <div className="rounded-md border border-[#E4E0D8] bg-white p-7">
        <h1 className="font-serif text-3xl font-medium text-[#18181B]">Bejelentkezés</h1>
        <p className="mt-1.5 text-xs text-[#6B665E]">
          Lépj be a cikkek írásához vagy moderálásához.
        </p>

        {error && (
          <div className="mt-4 rounded-md border border-[#E5B8B0] bg-[#FDF2F0] px-3.5 py-2.5 text-xs text-[#8F2A1A]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-medium text-[#5C5852]">
              E-mail cím
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@blog.test"
              className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAF9F5]/50 px-3 py-2 text-sm focus:border-[#18181B] focus:bg-white focus:outline-none"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-[#9A3412]">{fieldErrors.email[0]}</p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-medium text-[#5C5852]">
              Jelszó
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAF9F5]/50 px-3 py-2 text-sm focus:border-[#18181B] focus:bg-white focus:outline-none"
            />
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-[#9A3412]">{fieldErrors.password[0]}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full cursor-pointer rounded-md bg-[#18181B] py-2 text-sm font-medium text-[#FAF9F5] transition-colors hover:bg-[#302F2C] disabled:opacity-50"
          >
            {isSubmitting ? 'Belépés...' : 'Belépés'}
          </button>
        </form>

        <div className="mt-6 border-t border-[#E4E0D8] pt-4 font-mono text-[11px] text-[#6B665E]">
          <p className="text-[#18181B]">Teszt fiókok (jelszó: password)</p>
          <p className="mt-1">admin@blog.test · author@blog.test</p>
        </div>

        <p className="mt-5 text-center text-xs text-[#6B665E]">
          Nincs még fiókod?{' '}
          <Link to="/register" className="font-medium text-[#9A3412] underline underline-offset-4">
            Regisztráció
          </Link>
        </p>
      </div>
    </div>
  );
}
