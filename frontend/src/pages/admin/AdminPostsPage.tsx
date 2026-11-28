import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { PaginatedResponse, PaginationMeta, Post } from '../../types/blog';

export function AdminPostsPage() {
  const { isAdmin } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPosts = useCallback((targetPage: number) => {
    setIsLoading(true);
    setError(null);

    api
      .get<PaginatedResponse<Post>>('/admin/posts', { params: { page: targetPage } })
      .then((res) => {
        setPosts(res.data.data);
        setMeta(res.data.meta);
      })
      .catch(() => {
        setError('Nem sikerült betölteni a posztokat.');
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    loadPosts(page);
  }, [page, loadPosts]);

  const handleDelete = async (post: Post) => {
    if (!window.confirm(`Biztosan törlöd a(z) "${post.title}" bejegyzést?`)) {
      return;
    }

    try {
      await api.delete(`/posts/${post.id}`);
      loadPosts(page);
    } catch {
      setError('A poszt törlése sikertelen volt.');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E0D8] pb-6">
        <div>
          <p className="font-mono text-[11px] tracking-[0.14em] text-[#9A3412] uppercase">
            Szerkesztőség
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-[#18181B]">
            {isAdmin ? 'Összes bejegyzés' : 'Saját bejegyzéseim'}
          </h1>
          <p className="mt-1 text-xs text-[#6B665E]">
            {isAdmin
              ? 'Adminisztrátorként minden szerző cikkét kezelheted.'
              : 'Piszkozatok és publikált cikkek kezelése.'}
          </p>
        </div>

        <Link
          to="/admin/posts/new"
          className="rounded-md bg-[#18181B] px-4 py-2 text-xs font-medium text-[#FAF9F5] transition-colors hover:bg-[#302F2C]"
        >
          + Új bejegyzés
        </Link>
      </div>

      {error && (
        <div className="mt-6 rounded-md border border-[#E5B8B0] bg-[#FDF2F0] px-4 py-3 text-xs text-[#8F2A1A]">
          {error}
        </div>
      )}

      <div className="mt-6 overflow-hidden rounded-md border border-[#E4E0D8] bg-white">
        {isLoading ? (
          <div className="p-10 text-center font-mono text-xs text-[#6B665E]">Betöltés...</div>
        ) : posts.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-[#5C5852]">Még nincs létrehozott bejegyzésed.</p>
            <Link
              to="/admin/posts/new"
              className="mt-4 inline-block text-xs font-medium text-[#9A3412] underline underline-offset-4"
            >
              Első cikk megírása →
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E4E0D8] text-left text-sm">
              <thead className="bg-[#FAF9F5] font-mono text-[11px] tracking-wider text-[#6B665E] uppercase">
                <tr>
                  <th className="px-4 py-3 font-medium">Cím</th>
                  <th className="px-4 py-3 font-medium">Státusz</th>
                  <th className="px-4 py-3 font-medium">Kategória</th>
                  {isAdmin && <th className="px-4 py-3 font-medium">Szerző</th>}
                  <th className="px-4 py-3 font-medium">Frissítve</th>
                  <th className="px-4 py-3 text-right font-medium">Műveletek</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE5]">
                {posts.map((post) => (
                  <tr key={post.id} className="hover:bg-[#FAF9F5]/60">
                    <td className="px-4 py-3.5 font-medium text-[#18181B]">
                      <div className="flex items-center gap-2">
                        <span>{post.title}</span>
                        {post.status === 'published' && (
                          <Link
                            to={`/posts/${post.slug}`}
                            title="Megtekintés"
                            className="font-mono text-xs text-[#6B665E] hover:text-[#9A3412]"
                          >
                            ↗
                          </Link>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs">
                      {post.status === 'published' ? (
                        <span className="text-[#1E5236]">● Publikálva</span>
                      ) : (
                        <span className="text-[#9A3412]">○ Piszkozat</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#5C5852]">
                      {post.category?.name ?? '—'}
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3.5 text-xs text-[#5C5852]">
                        {post.author?.name ?? '—'}
                      </td>
                    )}
                    <td className="px-4 py-3.5 font-mono text-xs text-[#787268]">
                      {post.updated_at
                        ? new Date(post.updated_at).toLocaleDateString('hu-HU')
                        : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs">
                      <div className="inline-flex items-center gap-4">
                        <Link
                          to={`/admin/posts/${post.id}/edit`}
                          className="font-medium text-[#18181B] underline-offset-4 hover:text-[#9A3412] hover:underline"
                        >
                          Szerkesztés
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(post)}
                          className="cursor-pointer font-medium text-[#8F2A1A] underline-offset-4 hover:underline"
                        >
                          Törlés
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {meta && meta.last_page > 1 && (
        <div className="mt-5 flex items-center justify-between text-xs text-[#6B665E]">
          <span className="font-mono">
            {meta.current_page} / {meta.last_page} oldal
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="cursor-pointer rounded-md border border-[#D8D3C8] bg-white px-3 py-1.5 disabled:opacity-40"
            >
              ← Előző
            </button>
            <button
              type="button"
              disabled={page >= meta.last_page}
              onClick={() => setPage((p) => p + 1)}
              className="cursor-pointer rounded-md border border-[#D8D3C8] bg-white px-3 py-1.5 disabled:opacity-40"
            >
              Következő →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
