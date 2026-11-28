import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/client';
import type { Category, PaginatedResponse, PaginationMeta, Post, Tag } from '../types/blog';

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [posts, setPosts] = useState<Post[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [searchInput, setSearchInput] = useState(searchParams.get('search') ?? '');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const activeSearch = searchParams.get('search') ?? '';
  const activeCategory = searchParams.get('category') ?? '';
  const activeTag = searchParams.get('tag') ?? '';
  const activePage = Number(searchParams.get('page') ?? '1') || 1;

  useEffect(() => {
    Promise.all([
      api.get<{ data: Category[] }>('/categories'),
      api.get<{ data: Tag[] }>('/tags'),
    ])
      .then(([catRes, tagRes]) => {
        setCategories(catRes.data.data);
        setTags(tagRes.data.data);
      })
      .catch(() => {
        // Supplementary filters; post fetch surfaces main errors.
      });
  }, []);

  useEffect(() => {
    setIsLoading(true);
    setError(null);

    api
      .get<PaginatedResponse<Post>>('/posts', {
        params: {
          search: activeSearch || undefined,
          category: activeCategory || undefined,
          tag: activeTag || undefined,
          page: activePage,
        },
      })
      .then((res) => {
        setPosts(res.data.data);
        setMeta(res.data.meta);
      })
      .catch(() => {
        setError('Nem sikerült betölteni a bejegyzéseket.');
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [activeSearch, activeCategory, activeTag, activePage]);

  const updateFilter = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
    });
    if (!('page' in updates)) {
      next.delete('page');
    }
    setSearchParams(next);
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    updateFilter({ search: searchInput.trim() || null });
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const hasFilters = Boolean(activeSearch || activeCategory || activeTag);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <section className="border-b border-[#E4E0D8] pb-8">
        <p className="font-mono text-[11px] tracking-[0.14em] text-[#9A3412] uppercase">
          Műszaki folyóirat
        </p>
        <h1 className="mt-2 font-serif text-4xl font-medium tracking-tight text-[#18181B] sm:text-5xl">
          Architektúra, kód és gyakorlat.
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#5C5852]">
          Válogatott cikkek és műhelyjegyzetek backend tervezésről, API-król és modern frontend rendszerekről.
        </p>

        <form
          onSubmit={handleSearchSubmit}
          className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:items-center"
        >
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Keresés címben vagy szövegben..."
            className="flex-1 rounded-md border border-[#D8D3C8] bg-white px-3.5 py-2 text-sm text-[#18181B] placeholder:text-[#8E8980] focus:border-[#18181B] focus:outline-none"
          />

          <select
            aria-label="Kategória szűrő"
            value={activeCategory}
            onChange={(e) => updateFilter({ category: e.target.value || null })}
            className="rounded-md border border-[#D8D3C8] bg-white px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none"
          >
            <option value="">Minden kategória</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>

          <button
            type="submit"
            className="cursor-pointer rounded-md bg-[#18181B] px-4 py-2 text-sm font-medium text-[#FAF9F5] transition-colors hover:bg-[#302F2C]"
          >
            Keresés
          </button>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="cursor-pointer px-2.5 py-2 text-xs font-medium text-[#6B665E] underline-offset-4 hover:text-[#18181B] hover:underline"
            >
              Törlés
            </button>
          )}
        </form>

        {tags.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-mono text-[11px] tracking-wider text-[#8E8980] uppercase">
              Témák:
            </span>
            {tags.map((tag) => {
              const selected = activeTag === tag.slug;
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => updateFilter({ tag: selected ? null : tag.slug })}
                  className={`cursor-pointer font-mono text-xs transition-colors ${
                    selected
                      ? 'font-medium text-[#9A3412] underline decoration-[#9A3412] underline-offset-4'
                      : 'text-[#6B665E] hover:text-[#18181B]'
                  }`}
                >
                  #{tag.name}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {error && (
        <div className="mt-6 rounded-md border border-[#E5B8B0] bg-[#FDF2F0] px-4 py-3 text-sm text-[#8F2A1A]">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="divide-y divide-[#E4E0D8]">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="animate-pulse py-8">
              <div className="h-3 w-40 rounded bg-[#EAE6DD]" />
              <div className="mt-3 h-7 w-2/3 rounded bg-[#EAE6DD]" />
              <div className="mt-3 h-4 w-full rounded bg-[#F0EDE5]" />
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="py-16 text-center">
          <p className="font-serif text-xl text-[#18181B]">
            Nincs a keresésnek megfelelő bejegyzés.
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 cursor-pointer text-sm font-medium text-[#9A3412] underline underline-offset-4"
            >
              Összes szűrő visszaállítása
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="divide-y divide-[#E4E0D8]">
            {posts.map((post) => (
              <article key={post.id} className="group py-8">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tracking-wider text-[#6B665E] uppercase">
                      {post.category && (
                        <>
                          <button
                            type="button"
                            onClick={() => updateFilter({ category: post.category?.slug ?? null })}
                            className="cursor-pointer font-medium text-[#9A3412] hover:underline"
                          >
                            {post.category.name}
                          </button>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      {post.published_at && (
                        <time dateTime={post.published_at}>
                          {new Date(post.published_at).toLocaleDateString('hu-HU')}
                        </time>
                      )}
                      {post.author && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{post.author.name}</span>
                        </>
                      )}
                    </div>

                    <Link to={`/posts/${post.slug}`} className="mt-2 block">
                      <h2 className="font-serif text-2xl leading-snug font-medium tracking-tight text-[#18181B] transition-colors group-hover:text-[#9A3412] sm:text-[26px]">
                        {post.title}
                      </h2>
                    </Link>

                    <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-[#5C5852]">
                      {post.body}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      {post.tags && post.tags.length > 0 ? (
                        <div className="flex flex-wrap gap-3">
                          {post.tags.map((tag) => (
                            <button
                              key={tag.id}
                              type="button"
                              onClick={() => updateFilter({ tag: tag.slug })}
                              className="cursor-pointer font-mono text-xs text-[#787268] transition-colors hover:text-[#18181B]"
                            >
                              #{tag.name}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span />
                      )}

                      <Link
                        to={`/posts/${post.slug}`}
                        className="text-xs font-medium text-[#18181B] underline-offset-4 group-hover:text-[#9A3412] group-hover:underline"
                      >
                        Olvasás →
                      </Link>
                    </div>
                  </div>

                  {post.cover_image && (
                    <Link
                      to={`/posts/${post.slug}`}
                      className="block shrink-0 overflow-hidden rounded-sm border border-[#E4E0D8] sm:w-48"
                    >
                      <img
                        src={post.cover_image}
                        alt={post.title}
                        className="aspect-[16/10] w-full object-cover transition-opacity duration-200 group-hover:opacity-90"
                      />
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>

          {meta && meta.last_page > 1 && (
            <div className="flex items-center justify-between border-t border-[#E4E0D8] pt-6">
              <span className="font-mono text-xs text-[#6B665E]">
                {meta.current_page} / {meta.last_page} oldal · {meta.total} cikk
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={meta.current_page <= 1}
                  onClick={() => updateFilter({ page: String(meta.current_page - 1) })}
                  className="cursor-pointer rounded-md border border-[#D8D3C8] bg-white px-3.5 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:border-[#18181B] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ← Előző
                </button>
                <button
                  type="button"
                  disabled={meta.current_page >= meta.last_page}
                  onClick={() => updateFilter({ page: String(meta.current_page + 1) })}
                  className="cursor-pointer rounded-md border border-[#D8D3C8] bg-white px-3.5 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:border-[#18181B] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Következő →
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
