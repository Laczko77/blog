import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../../api/client';
import type { Category, Post, Tag, ValidationErrors } from '../../types/blog';
import { extractApiError } from '../../utils/errors';

export function PostFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [body, setBody] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);
  const [status, setStatus] = useState<'draft' | 'published'>('draft');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [removeExistingCover, setRemoveExistingCover] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [catRes, tagRes] = await Promise.all([
          api.get<{ data: Category[] }>('/categories'),
          api.get<{ data: Tag[] }>('/tags'),
        ]);
        setCategories(catRes.data.data);
        setTags(tagRes.data.data);

        if (isEditing && id) {
          const postRes = await api.get<{ data: Post }>(`/admin/posts/${id}`);
          const post = postRes.data.data;
          setTitle(post.title);
          setSlug(post.slug);
          setBody(post.body);
          setCategoryId(post.category ? String(post.category.id) : '');
          setSelectedTagIds(post.tags ? post.tags.map((t) => t.id) : []);
          setStatus(post.status);
          setCoverPreview(post.cover_image);
        }
      } catch (err) {
        setError(extractApiError(err).message);
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, [id, isEditing]);

  const toggleTag = (tagId: number) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((item) => item !== tagId) : [...prev, tagId],
    );
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setCoverFile(file);
    setRemoveExistingCover(false);
    if (file) {
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  const handleRemoveCover = () => {
    setCoverFile(null);
    setCoverPreview(null);
    setRemoveExistingCover(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setFieldErrors({});

    const formData = new FormData();
    formData.append('title', title);
    if (slug.trim()) {
      formData.append('slug', slug.trim());
    }
    formData.append('body', body);
    formData.append('status', status);
    formData.append('category_id', categoryId);
    formData.append('tags_submitted', '1');
    selectedTagIds.forEach((tagId) => {
      formData.append('tags[]', String(tagId));
    });
    if (coverFile) {
      formData.append('cover_image', coverFile);
    } else if (isEditing && removeExistingCover) {
      formData.append('remove_cover_image', '1');
    }

    if (isEditing) {
      formData.append('_method', 'PUT');
    }

    try {
      const endpoint = isEditing && id ? `/posts/${id}` : '/posts';
      await api.post(endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      navigate('/admin/posts');
    } catch (err) {
      const parsed = extractApiError(err);
      setError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center font-mono text-xs text-[#6B665E]">
        Űrlap betöltése...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link
        to="/admin/posts"
        className="font-mono text-xs text-[#6B665E] transition-colors hover:text-[#18181B]"
      >
        ← Vissza a bejegyzésekhez
      </Link>

      <div className="mt-6 rounded-md border border-[#E4E0D8] bg-white p-6 sm:p-8">
        <h1 className="font-serif text-3xl font-medium text-[#18181B]">
          {isEditing ? 'Bejegyzés szerkesztése' : 'Új bejegyzés'}
        </h1>

        {error && (
          <div className="mt-4 rounded-md border border-[#E5B8B0] bg-[#FDF2F0] px-4 py-3 text-xs text-[#8F2A1A]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="title" className="block text-xs font-medium text-[#5C5852]">
              Cím
            </label>
            <input
              id="title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAF9F5]/50 px-3.5 py-2 text-sm focus:border-[#18181B] focus:bg-white focus:outline-none"
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs text-[#9A3412]">{fieldErrors.title[0]}</p>
            )}
          </div>

          <div>
            <label htmlFor="slug" className="block text-xs font-medium text-[#5C5852]">
              Slug (opcionális – üresen hagyva automatikus)
            </label>
            <input
              id="slug"
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="pl. laravel-sanctum-utmutato"
              className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAF9F5]/50 px-3.5 py-2 font-mono text-xs focus:border-[#18181B] focus:bg-white focus:outline-none"
            />
            {fieldErrors.slug && (
              <p className="mt-1 text-xs text-[#9A3412]">{fieldErrors.slug[0]}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="category_id" className="block text-xs font-medium text-[#5C5852]">
                Kategória
              </label>
              <select
                id="category_id"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-white px-3.5 py-2 text-sm focus:border-[#18181B] focus:outline-none"
              >
                <option value="">Nincs kategória</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {fieldErrors.category_id && (
                <p className="mt-1 text-xs text-[#9A3412]">{fieldErrors.category_id[0]}</p>
              )}
            </div>

            <div>
              <label htmlFor="status" className="block text-xs font-medium text-[#5C5852]">
                Státusz
              </label>
              <select
                id="status"
                value={status}
                onChange={(e) => setStatus(e.target.value as 'draft' | 'published')}
                className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-white px-3.5 py-2 text-sm focus:border-[#18181B] focus:outline-none"
              >
                <option value="draft">Piszkozat (Draft)</option>
                <option value="published">Publikált (Published)</option>
              </select>
              {fieldErrors.status && (
                <p className="mt-1 text-xs text-[#9A3412]">{fieldErrors.status[0]}</p>
              )}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#5C5852]">Címkék</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {tags.map((tag) => {
                const selected = selectedTagIds.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => toggleTag(tag.id)}
                    className={`cursor-pointer rounded-md border px-2.5 py-1 font-mono text-xs transition-colors ${
                      selected
                        ? 'border-[#18181B] bg-[#18181B] text-[#FAF9F5]'
                        : 'border-[#D8D3C8] bg-white text-[#5C5852] hover:border-[#18181B]'
                    }`}
                  >
                    #{tag.name}
                  </button>
                );
              })}
            </div>
            {fieldErrors.tags && (
              <p className="mt-1 text-xs text-[#9A3412]">{fieldErrors.tags[0]}</p>
            )}
          </div>

          <div>
            <span className="block text-xs font-medium text-[#5C5852]">
              Borítókép (JPG, PNG, WEBP · max. 2 MB)
            </span>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <label className="cursor-pointer rounded-md border border-[#D8D3C8] bg-[#FAF9F5] px-3.5 py-2 text-xs font-medium text-[#18181B] hover:border-[#18181B]">
                Fájl kiválasztása
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>

              {coverPreview && (
                <button
                  type="button"
                  onClick={handleRemoveCover}
                  className="cursor-pointer text-xs font-medium text-[#8F2A1A] underline underline-offset-4"
                >
                  Kép eltávolítása
                </button>
              )}
            </div>

            {coverPreview && (
              <img
                src={coverPreview}
                alt="Borítókép előnézet"
                className="mt-3 max-h-56 rounded-sm border border-[#E4E0D8] object-cover"
              />
            )}

            {fieldErrors.cover_image && (
              <p className="mt-1 text-xs text-[#9A3412]">{fieldErrors.cover_image[0]}</p>
            )}
          </div>

          <div>
            <label htmlFor="body" className="block text-xs font-medium text-[#5C5852]">
              Tartalom
            </label>
            <textarea
              id="body"
              required
              rows={11}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAF9F5]/50 px-3.5 py-2.5 text-sm leading-relaxed focus:border-[#18181B] focus:bg-white focus:outline-none"
            />
            {fieldErrors.body && (
              <p className="mt-1 text-xs text-[#9A3412]">{fieldErrors.body[0]}</p>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-[#E4E0D8] pt-5">
            <Link
              to="/admin/posts"
              className="rounded-md border border-[#D8D3C8] px-4 py-2 text-xs font-medium text-[#5C5852] hover:border-[#18181B] hover:text-[#18181B]"
            >
              Mégse
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="cursor-pointer rounded-md bg-[#18181B] px-5 py-2 text-xs font-medium text-[#FAF9F5] transition-colors hover:bg-[#302F2C] disabled:opacity-50"
            >
              {isSubmitting ? 'Mentés...' : isEditing ? 'Módosítások mentése' : 'Mentés'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
