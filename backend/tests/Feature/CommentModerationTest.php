<?php

namespace Tests\Feature;

use App\Models\Comment;
use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CommentModerationTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_can_submit_comment_which_defaults_to_pending(): void
    {
        $post = Post::factory()->published()->create(['slug' => 'commentable-post']);

        $response = $this->postJson("/api/posts/{$post->id}/comments", [
            'author_name' => 'Guest Reader',
            'body' => 'Very helpful post!',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.author_name', 'Guest Reader')
            ->assertJsonPath('data.is_approved', false);

        $this->assertDatabaseHas('comments', [
            'post_id' => $post->id,
            'author_name' => 'Guest Reader',
            'is_approved' => false,
        ]);

        // Pending comment must not appear in public post view
        $this->getJson('/api/posts/commentable-post')
            ->assertOk()
            ->assertJsonCount(0, 'data.comments');
    }

    public function test_authenticated_user_comment_associates_user_and_defaults_to_pending(): void
    {
        $user = User::factory()->author()->create(['name' => 'Logged In Reader']);
        $post = Post::factory()->published()->create();

        Sanctum::actingAs($user);

        $this->postJson("/api/posts/{$post->id}/comments", [
            'body' => 'Signed-in feedback.',
        ])->assertCreated()
            ->assertJsonPath('data.user_id', $user->id)
            ->assertJsonPath('data.author_name', 'Logged In Reader')
            ->assertJsonPath('data.is_approved', false);
    }

    public function test_comment_validation_and_draft_post_restrictions(): void
    {
        $published = Post::factory()->published()->create();
        $draft = Post::factory()->draft()->create();

        $this->postJson("/api/posts/{$published->id}/comments", [
            'author_name' => '',
            'body' => '',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['author_name', 'body']);

        $this->postJson("/api/posts/{$draft->id}/comments", [
            'author_name' => 'Guest',
            'body' => 'Trying to comment on draft.',
        ])->assertNotFound();
    }

    public function test_non_admin_cannot_moderate_comments(): void
    {
        $author = User::factory()->author()->create();
        $comment = Comment::factory()->pending()->create();

        $this->getJson('/api/admin/comments/pending')->assertUnauthorized();
        $this->patchJson("/api/admin/comments/{$comment->id}/approve")->assertUnauthorized();
        $this->deleteJson("/api/admin/comments/{$comment->id}")->assertUnauthorized();

        Sanctum::actingAs($author);

        $this->getJson('/api/admin/comments/pending')->assertForbidden();
        $this->patchJson("/api/admin/comments/{$comment->id}/approve")->assertForbidden();
        $this->deleteJson("/api/admin/comments/{$comment->id}")->assertForbidden();
    }

    public function test_admin_can_list_approve_and_delete_pending_comments(): void
    {
        $admin = User::factory()->admin()->create();
        $post = Post::factory()->published()->create(['slug' => 'moderated-post']);

        $pendingApprove = Comment::factory()->for($post)->pending()->create(['body' => 'Approve me']);
        $pendingDelete = Comment::factory()->for($post)->pending()->create(['body' => 'Spam comment']);
        Comment::factory()->for($post)->approved()->create(['body' => 'Already approved']);

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/comments/pending')
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->patchJson("/api/admin/comments/{$pendingApprove->id}/approve")
            ->assertOk()
            ->assertJsonPath('data.is_approved', true);

        $this->getJson('/api/posts/moderated-post')
            ->assertOk()
            ->assertJsonCount(2, 'data.comments');

        $this->deleteJson("/api/admin/comments/{$pendingDelete->id}")
            ->assertOk();

        $this->assertDatabaseMissing('comments', ['id' => $pendingDelete->id]);
    }

    public function test_comment_submission_is_rate_limited(): void
    {
        $post = Post::factory()->published()->create();

        for ($i = 0; $i < 10; $i++) {
            $this->postJson("/api/posts/{$post->id}/comments", [
                'author_name' => 'Guest Reader',
                'body' => "Comment {$i}",
            ])->assertCreated();
        }

        $this->postJson("/api/posts/{$post->id}/comments", [
            'author_name' => 'Guest Reader',
            'body' => 'Too many comments',
        ])->assertTooManyRequests();
    }
}
