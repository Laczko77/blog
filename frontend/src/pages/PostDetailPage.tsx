import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { Post, ValidationErrors } from '../types/blog';
import { extractApiError } from '../utils/errors';

export function PostDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const [post, setPost] = useState<Post | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [authorName, setAuthorName] = useState('');
  const [commentBody, setCommentBody] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});

  useEffect(() => {
    if (!slug) return;
    setIsLoading(true);
    setNotFound(false);

    api
      .get<{ data: Post }>(`/posts/${slug}`)
      .then((res) => {
        setPost(res.data.data);
      })
      .catch(() => {
        setNotFound(true);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [slug]);

  const handleCommentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!post) return;

    setIsSubmitting(true);
    setSubmitSuccess(null);
    setSubmitError(null);
    setFieldErrors({});

    try {
      await api.post(`/posts/${post.id}/comments`, {
        body: commentBody,
        ...(user ? {} : { author_name: authorName }),
      });

      setCommentBody('');
      if (!user) setAuthorName('');
      setSubmitSuccess(
        'Köszönjük a hozzászólást! A komment moderálásra vár, jóváhagyás után jelenik meg az oldalon.',
      );
    } catch (err) {
      const parsed = extractApiError(err);
      setSubmitError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center font-mono text-xs text-[#6B665E]">
        Bejegyzés betöltése...
      </div>
    );
  }

  if (notFound || !post) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-serif text-3xl font-medium text-[#18181B]">
          A bejegyzés nem található
        </h1>
        <p className="mt-2 text-sm text-[#5C5852]">
          Lehet, hogy a cikk még piszkozat státuszban van vagy törölték.
        </p>
        <Link
          to="/"
          className="mt-6 inline-block text-sm font-medium text-[#9A3412] underline underline-offset-4"
        >
          ← Vissza a főoldalra
        </Link>
      </div>
    );
  }

  const approvedComments = post.comments ?? [];

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
      <Link
        to="/"
        className="font-mono text-xs text-[#6B665E] transition-colors hover:text-[#18181B]"
      >
        ← Összes cikk
      </Link>

      <article className="mt-8">
        <header className="border-b border-[#E4E0D8] pb-7">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tracking-wider text-[#6B665E] uppercase">
            {post.category && (
              <>
                <Link
                  to={`/?category=${post.category.slug}`}
                  className="font-medium text-[#9A3412] hover:underline"
                >
                  {post.category.name}
                </Link>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>{post.author?.name ?? 'Szerző'}</span>
            {post.published_at && (
              <>
                <span aria-hidden="true">·</span>
                <time dateTime={post.published_at}>
                  {new Date(post.published_at).toLocaleDateString('hu-HU')}
                </time>
              </>
            )}
          </div>

          <h1 className="mt-3 font-serif text-3xl leading-[1.15] font-medium tracking-tight text-[#18181B] sm:text-5xl">
            {post.title}
          </h1>

          {post.tags && post.tags.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-3">
              {post.tags.map((tag) => (
                <Link
                  key={tag.id}
                  to={`/?tag=${tag.slug}`}
                  className="font-mono text-xs text-[#6B665E] hover:text-[#18181B]"
                >
                  #{tag.name}
                </Link>
              ))}
            </div>
          )}
        </header>

        {post.cover_image && (
          <figure className="mt-8">
            <img
              src={post.cover_image}
              alt={post.title}
              className="max-h-[420px] w-full rounded-sm border border-[#E4E0D8] object-cover"
            />
          </figure>
        )}

        <div className="mt-8 space-y-5 text-[16px] leading-[1.8] whitespace-pre-line text-[#27272A]">
          {post.body}
        </div>
      </article>

      <section className="mt-14 border-t border-[#E4E0D8] pt-10">
        <h2 className="font-serif text-2xl font-medium text-[#18181B]">
          Hozzászólások{' '}
          <span className="font-mono text-sm font-normal text-[#6B665E]">
            ({approvedComments.length})
          </span>
        </h2>

        {approvedComments.length === 0 ? (
          <p className="mt-4 text-sm text-[#6B665E]">
            Még nincs jóváhagyott hozzászólás ehhez a cikkhez.
          </p>
        ) : (
          <ul className="mt-6 divide-y divide-[#E4E0D8]">
            {approvedComments.map((comment) => (
              <li key={comment.id} className="py-5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#18181B]">{comment.author_name}</span>
                  {comment.created_at && (
                    <span className="font-mono text-[11px] text-[#787268]">
                      {new Date(comment.created_at).toLocaleString('hu-HU')}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#3F3F46]">{comment.body}</p>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={handleCommentSubmit} className="mt-8 border-t border-[#E4E0D8] pt-7">
          <h3 className="text-sm font-semibold text-[#18181B]">Új hozzászólás</h3>

          {submitSuccess && (
            <div className="mt-3 rounded-md border border-[#B8D4C2] bg-[#F1F8F4] px-4 py-3 text-sm text-[#1E5236]">
              {submitSuccess}
            </div>
          )}

          {submitError && (
            <div className="mt-3 rounded-md border border-[#E5B8B0] bg-[#FDF2F0] px-4 py-3 text-sm text-[#8F2A1A]">
              {submitError}
            </div>
          )}

          {!user ? (
            <div className="mt-4">
              <label className="block text-xs font-medium text-[#5C5852]" htmlFor="author_name">
                Neved
              </label>
              <input
                id="author_name"
                type="text"
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Pl. Kiss Péter"
                className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-white px-3.5 py-2 text-sm focus:border-[#18181B] focus:outline-none"
              />
              {fieldErrors.author_name && (
                <p className="mt-1 text-xs text-[#9A3412]">{fieldErrors.author_name[0]}</p>
              )}
            </div>
          ) : (
            <p className="mt-2 text-xs text-[#6B665E]">
              Beküldés mint <span className="font-medium text-[#18181B]">{user.name}</span>.
            </p>
          )}

          <div className="mt-4">
            <label className="block text-xs font-medium text-[#5C5852]" htmlFor="comment_body">
              Üzenet
            </label>
            <textarea
              id="comment_body"
              required
              rows={3}
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              placeholder="Írd meg a véleményed..."
              className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-white px-3.5 py-2 text-sm focus:border-[#18181B] focus:outline-none"
            />
            {fieldErrors.body && (
              <p className="mt-1 text-xs text-[#9A3412]">{fieldErrors.body[0]}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-4 cursor-pointer rounded-md bg-[#18181B] px-4 py-2 text-xs font-medium text-[#FAF9F5] transition-colors hover:bg-[#302F2C] disabled:opacity-50"
          >
            {isSubmitting ? 'Küldés...' : 'Hozzászólás beküldése'}
          </button>
        </form>
      </section>
    </div>
  );
}
