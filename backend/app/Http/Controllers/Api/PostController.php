<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StorePostRequest;
use App\Http\Requests\UpdatePostRequest;
use App\Http\Resources\PostResource;
use App\Models\Post;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class PostController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $posts = Post::query()
            ->published()
            ->with(['user', 'category', 'tags'])
            ->filter($request->only(['search', 'category', 'tag']))
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->paginate(10);

        return PostResource::collection($posts);
    }

    public function show(string $slug): PostResource
    {
        $post = Post::query()
            ->published()
            ->with(['user', 'category', 'tags', 'approvedComments.user'])
            ->where('slug', $slug)
            ->firstOrFail();

        return new PostResource($post);
    }

    public function adminIndex(Request $request): AnonymousResourceCollection
    {
        $this->authorize('viewAny', Post::class);

        $posts = Post::query()
            ->visibleForEditor($request->user())
            ->with(['user', 'category', 'tags'])
            ->filter($request->only(['search', 'category', 'tag']))
            ->latest('updated_at')
            ->paginate(10);

        return PostResource::collection($posts);
    }

    public function adminShow(Post $post): PostResource
    {
        $this->authorize('view', $post);

        $post->load(['user', 'category', 'tags']);

        return new PostResource($post);
    }

    public function store(StorePostRequest $request): JsonResponse
    {
        $this->authorize('create', Post::class);

        $data = $request->validated();
        $status = $data['status'] ?? Post::STATUS_DRAFT;
        $coverPath = $request->hasFile('cover_image')
            ? $request->file('cover_image')->store('covers', 'public')
            : null;

        $post = Post::create([
            'user_id' => $request->user()->id,
            'category_id' => $data['category_id'] ?? null,
            'title' => $data['title'],
            'slug' => $this->resolveSlug($data['slug'] ?? null, $data['title']),
            'body' => $data['body'],
            'cover_image' => $coverPath,
            'status' => $status,
            'published_at' => $status === Post::STATUS_PUBLISHED ? now() : null,
        ]);

        if (array_key_exists('tags', $data)) {
            $post->tags()->sync($data['tags'] ?? []);
        }

        $post->load(['user', 'category', 'tags']);

        return (new PostResource($post))
            ->response()
            ->setStatusCode(201);
    }

    public function update(UpdatePostRequest $request, Post $post): PostResource
    {
        $this->authorize('update', $post);

        $data = $request->validated();

        if ($request->hasFile('cover_image')) {
            $this->deleteCoverImage($post->cover_image);
            $post->cover_image = $request->file('cover_image')->store('covers', 'public');
        } elseif ($request->boolean('remove_cover_image')) {
            $this->deleteCoverImage($post->cover_image);
            $post->cover_image = null;
        }

        $newTitle = $data['title'] ?? $post->title;
        $newStatus = $data['status'] ?? $post->status;

        $post->fill([
            'category_id' => array_key_exists('category_id', $data) ? $data['category_id'] : $post->category_id,
            'title' => $newTitle,
            'slug' => array_key_exists('slug', $data) && filled($data['slug'])
                ? Str::slug($data['slug'])
                : $post->slug,
            'body' => $data['body'] ?? $post->body,
            'status' => $newStatus,
            'published_at' => $newStatus === Post::STATUS_PUBLISHED && $post->published_at === null
                ? now()
                : $post->published_at,
        ]);

        $post->save();

        if (array_key_exists('tags', $data)) {
            $post->tags()->sync($data['tags'] ?? []);
        }

        $post->load(['user', 'category', 'tags']);

        return new PostResource($post);
    }

    public function destroy(Post $post): JsonResponse
    {
        $this->authorize('delete', $post);

        $this->deleteCoverImage($post->cover_image);
        $post->delete();

        return response()->json([
            'message' => 'Post deleted successfully.',
        ]);
    }

    private function deleteCoverImage(?string $path): void
    {
        if ($path !== null && Storage::disk('public')->exists($path)) {
            Storage::disk('public')->delete($path);
        }
    }

    private function resolveSlug(?string $requestedSlug, string $title): string
    {
        if (filled($requestedSlug)) {
            return Str::slug($requestedSlug);
        }

        $base = Str::slug($title) ?: 'post';
        $slug = $base;
        $counter = 2;

        while (Post::where('slug', $slug)->exists()) {
            $slug = "{$base}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}
