import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import type { Comment, PaginatedResponse, PaginationMeta } from '../../types/blog';

export function CommentModerationPage() {
  const [comments, setComments] = useState<Comment[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadPending = useCallback((targetPage: number) => {
    setIsLoading(true);
    setError(null);

    api
      .get<PaginatedResponse<Comment>>('/admin/comments/pending', {
        params: { page: targetPage },
      })
      .then((res) => {
        setComments(res.data.data);
        setMeta(res.data.meta);
      })
      .catch(() => {
        setError('Nem sikerült betölteni a moderálásra váró kommenteket.');
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    loadPending(page);
  }, [page, loadPending]);

  const handleApprove = async (comment: Comment) => {
    setFeedback(null);
    try {
      await api.patch(`/admin/comments/${comment.id}/approve`);
      setComments((prev) => prev.filter((item) => item.id !== comment.id));
      setFeedback('A hozzászólás jóváhagyva és publikálva.');
    } catch {
      setError('A jóváhagyás sikertelen volt.');
    }
  };

  const handleDelete = async (comment: Comment) => {
    setFeedback(null);
    try {
      await api.delete(`/admin/comments/${comment.id}`);
      setComments((prev) => prev.filter((item) => item.id !== comment.id));
      setFeedback('A hozzászólás törölve.');
    } catch {
      setError('A törlés sikertelen volt.');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="border-b border-[#E4E0D8] pb-6">
        <p className="font-mono text-[11px] tracking-[0.14em] text-[#9A3412] uppercase">
          Adminisztráció
        </p>
        <h1 className="mt-1 font-serif text-3xl font-medium text-[#18181B]">
          Komment moderáció
        </h1>
        <p className="mt-1 text-xs text-[#6B665E]">
          Jóváhagyásra váró hozzászólások átnézése, publikálása vagy törlése.
        </p>
      </div>

      {feedback && (
        <div className="mt-5 rounded-md border border-[#B8D4C2] bg-[#F1F8F4] px-4 py-3 text-xs text-[#1E5236]">
          {feedback}
        </div>
      )}

      {error && (
        <div className="mt-5 rounded-md border border-[#E5B8B0] bg-[#FDF2F0] px-4 py-3 text-xs text-[#8F2A1A]">
          {error}
        </div>
      )}

      <div className="mt-6 divide-y divide-[#E4E0D8] rounded-md border border-[#E4E0D8] bg-white">
        {isLoading ? (
          <div className="p-10 text-center font-mono text-xs text-[#6B665E]">Betöltés...</div>
        ) : comments.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#5C5852]">
            Jelenleg nincs moderálásra váró hozzászólás.
          </div>
        ) : (
          comments.map((comment) => (
            <div
              key={comment.id}
              className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B665E]">
                  <span className="font-medium text-[#18181B]">{comment.author_name}</span>
                  {comment.post && (
                    <>
                      <span>·</span>
                      <Link
                        to={`/posts/${comment.post.slug}`}
                        className="text-[#9A3412] underline-offset-4 hover:underline"
                      >
                        {comment.post.title}
                      </Link>
                    </>
                  )}
                  {comment.created_at && (
                    <>
                      <span>·</span>
                      <span className="font-mono text-[11px]">
                        {new Date(comment.created_at).toLocaleString('hu-HU')}
                      </span>
                    </>
                  )}
                </div>
                <p className="text-sm leading-relaxed text-[#3F3F46]">{comment.body}</p>
              </div>

              <div className="flex shrink-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleApprove(comment)}
                  className="cursor-pointer rounded-md bg-[#18181B] px-3.5 py-1.5 text-xs font-medium text-[#FAF9F5] transition-colors hover:bg-[#302F2C]"
                >
                  Jóváhagyás
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(comment)}
                  className="cursor-pointer rounded-md border border-[#E5B8B0] px-3.5 py-1.5 text-xs font-medium text-[#8F2A1A] transition-colors hover:bg-[#FDF2F0]"
                >
                  Törlés
                </button>
              </div>
            </div>
          ))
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
