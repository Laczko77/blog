<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Comment;
use App\Models\Post;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PostTest extends TestCase
{
    use RefreshDatabase;

    private function fakeValidPng(string $name = 'cover.png', int $extraBytes = 0): UploadedFile
    {
        $tinyPng = base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
        );

        return UploadedFile::fake()->createWithContent(
            $name,
            $tinyPng.($extraBytes > 0 ? str_repeat("\0", $extraBytes) : '')
        );
    }

    public function test_public_posts_list_is_paginated_and_excludes_drafts(): void
    {
        $author = User::factory()->author()->create();
        $category = Category::factory()->create();

        Post::factory()->count(12)->published()->create([
            'user_id' => $author->id,
            'category_id' => $category->id,
        ]);

        Post::factory()->count(3)->draft()->create([
            'user_id' => $author->id,
            'category_id' => $category->id,
        ]);

        $response = $this->getJson('/api/posts');

        $response->assertOk()
            ->assertJsonCount(10, 'data')
            ->assertJsonPath('meta.total', 12)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonStructure([
                'data' => [
                    '*' => ['id', 'title', 'slug', 'body', 'status', 'author', 'category', 'tags'],
                ],
                'links',
                'meta',
            ]);
    }

    public function test_public_posts_can_be_searched_and_filtered_by_category_and_tag(): void
    {
        $laravelCategory = Category::create(['name' => 'Laravel', 'slug' => 'laravel']);
        $reactCategory = Category::create(['name' => 'React', 'slug' => 'react']);
        $sanctumTag = Tag::create(['name' => 'Sanctum', 'slug' => 'sanctum']);
        $viteTag = Tag::create(['name' => 'Vite', 'slug' => 'vite']);

        $matchingPost = Post::factory()->published()->create([
            'category_id' => $laravelCategory->id,
            'title' => 'Mastering Laravel Sanctum APIs',
            'body' => 'Clean token authentication guide.',
        ]);
        $matchingPost->tags()->attach($sanctumTag);

        $otherPost = Post::factory()->published()->create([
            'category_id' => $reactCategory->id,
            'title' => 'Building Fast React Interfaces',
            'body' => 'Using Vite and Tailwind.',
        ]);
        $otherPost->tags()->attach($viteTag);

        $this->getJson('/api/posts?search=Sanctum')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $matchingPost->id);

        $this->getJson('/api/posts?category=react')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $otherPost->id);

        $this->getJson('/api/posts?tag=sanctum')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $matchingPost->id);
    }

    public function test_public_post_detail_shows_only_approved_comments_and_hides_drafts(): void
    {
        $published = Post::factory()->published()->create(['slug' => 'published-article']);
        $draft = Post::factory()->draft()->create(['slug' => 'draft-article']);

        $approved = Comment::factory()->for($published)->approved()->create(['body' => 'Great read!']);
        Comment::factory()->for($published)->pending()->create(['body' => 'Hidden pending comment']);

        $this->getJson('/api/posts/published-article')
            ->assertOk()
            ->assertJsonPath('data.slug', 'published-article')
            ->assertJsonCount(1, 'data.comments')
            ->assertJsonPath('data.comments.0.id', $approved->id);

        $this->getJson('/api/posts/draft-article')->assertNotFound();
    }

    public function test_public_categories_and_tags_endpoints_return_lists(): void
    {
        Category::factory()->count(2)->create();
        Tag::factory()->count(3)->create();

        $this->getJson('/api/categories')->assertOk()->assertJsonCount(2, 'data');
        $this->getJson('/api/tags')->assertOk()->assertJsonCount(3, 'data');
    }

    public function test_author_can_create_and_update_post_with_cover_image(): void
    {
        Storage::fake('public');

        $author = User::factory()->author()->create();
        $category = Category::factory()->create();
        $tags = Tag::factory()->count(2)->create();

        Sanctum::actingAs($author);

        $firstCover = $this->fakeValidPng('first.png');

        $createResponse = $this->post('/api/posts', [
            'title' => 'My First Post',
            'body' => 'Detailed article content.',
            'category_id' => $category->id,
            'tags' => $tags->pluck('id')->all(),
            'status' => Post::STATUS_PUBLISHED,
            'cover_image' => $firstCover,
        ], ['Accept' => 'application/json']);

        $createResponse->assertCreated()
            ->assertJsonPath('data.title', 'My First Post')
            ->assertJsonPath('data.slug', 'my-first-post')
            ->assertJsonPath('data.status', Post::STATUS_PUBLISHED)
            ->assertJsonCount(2, 'data.tags');

        $post = Post::firstOrFail();
        $oldCoverPath = $post->cover_image;
        $this->assertNotNull($oldCoverPath);
        Storage::disk('public')->assertExists($oldCoverPath);

        $secondCover = $this->fakeValidPng('second.png');

        $updateResponse = $this->post("/api/posts/{$post->id}", [
            '_method' => 'PUT',
            'title' => 'Updated Post Title',
            'cover_image' => $secondCover,
        ], ['Accept' => 'application/json']);

        $updateResponse->assertOk()
            ->assertJsonPath('data.title', 'Updated Post Title');

        $post->refresh();
        $this->assertNotEquals($oldCoverPath, $post->cover_image);
        Storage::disk('public')->assertMissing($oldCoverPath);
        Storage::disk('public')->assertExists($post->cover_image);

        // Clearing category, tags, and cover image via form-data flags
        $this->post("/api/posts/{$post->id}", [
            '_method' => 'PUT',
            'category_id' => '',
            'tags_submitted' => '1',
            'remove_cover_image' => '1',
        ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.category', null)
            ->assertJsonCount(0, 'data.tags')
            ->assertJsonPath('data.cover_image', null);

        $post->refresh();
        $this->assertNull($post->category_id);
        $this->assertNull($post->cover_image);
        $this->assertCount(0, $post->tags);
    }

    public function test_post_store_validation_errors_return_422(): void
    {
        Storage::fake('public');

        $author = User::factory()->author()->create();
        Sanctum::actingAs($author);

        $this->postJson('/api/posts', [
            'title' => '',
            'body' => '',
            'status' => 'invalid-status',
            'category_id' => 99999,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['title', 'body', 'status', 'category_id']);

        $oversizedPng = $this->fakeValidPng('huge.png', 2100 * 1024);

        $this->post('/api/posts', [
            'title' => 'Valid Title',
            'body' => 'Valid Body',
            'cover_image' => $oversizedPng,
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['cover_image']);
    }
}
