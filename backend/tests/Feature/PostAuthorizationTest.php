<?php

namespace Tests\Feature;

use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PostAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_access_editorial_post_endpoints(): void
    {
        $post = Post::factory()->create();

        $this->getJson('/api/admin/posts')->assertUnauthorized();
        $this->getJson("/api/admin/posts/{$post->id}")->assertUnauthorized();
        $this->postJson('/api/posts', ['title' => 'X', 'body' => 'Y'])->assertUnauthorized();
        $this->putJson("/api/posts/{$post->id}", ['title' => 'Updated'])->assertUnauthorized();
        $this->deleteJson("/api/posts/{$post->id}")->assertUnauthorized();
    }

    public function test_author_can_manage_own_post_and_only_sees_own_posts_in_editor_list(): void
    {
        $authorA = User::factory()->author()->create();
        $authorB = User::factory()->author()->create();

        $ownPost = Post::factory()->draft()->create(['user_id' => $authorA->id]);
        Post::factory()->published()->create(['user_id' => $authorB->id]);

        Sanctum::actingAs($authorA);

        $this->getJson('/api/admin/posts')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $ownPost->id);

        $this->getJson("/api/admin/posts/{$ownPost->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $ownPost->id);

        $this->putJson("/api/posts/{$ownPost->id}", ['title' => 'Own Post Updated'])
            ->assertOk()
            ->assertJsonPath('data.title', 'Own Post Updated');

        $this->deleteJson("/api/posts/{$ownPost->id}")
            ->assertOk();

        $this->assertDatabaseMissing('posts', ['id' => $ownPost->id]);
    }

    public function test_author_cannot_view_update_or_delete_another_authors_post(): void
    {
        $authorA = User::factory()->author()->create();
        $authorB = User::factory()->author()->create();

        $otherAuthorsPost = Post::factory()->create([
            'user_id' => $authorB->id,
            'title' => 'Original Title',
        ]);

        Sanctum::actingAs($authorA);

        $this->getJson("/api/admin/posts/{$otherAuthorsPost->id}")
            ->assertForbidden();

        $this->putJson("/api/posts/{$otherAuthorsPost->id}", ['title' => 'Hijacked'])
            ->assertForbidden();

        $this->deleteJson("/api/posts/{$otherAuthorsPost->id}")
            ->assertForbidden();

        $this->assertDatabaseHas('posts', [
            'id' => $otherAuthorsPost->id,
            'title' => 'Original Title',
        ]);
    }

    public function test_admin_can_list_update_and_delete_any_authors_post(): void
    {
        $admin = User::factory()->admin()->create();
        $authorA = User::factory()->author()->create();
        $authorB = User::factory()->author()->create();

        $postA = Post::factory()->draft()->create(['user_id' => $authorA->id]);
        $postB = Post::factory()->published()->create(['user_id' => $authorB->id]);

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/posts')
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->putJson("/api/posts/{$postA->id}", ['title' => 'Edited By Admin'])
            ->assertOk()
            ->assertJsonPath('data.title', 'Edited By Admin');

        $this->deleteJson("/api/posts/{$postB->id}")
            ->assertOk();

        $this->assertDatabaseMissing('posts', ['id' => $postB->id]);
    }
}
