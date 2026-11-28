<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreCommentRequest;
use App\Http\Resources\CommentResource;
use App\Models\Comment;
use App\Models\Post;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CommentController extends Controller
{
    public function store(StoreCommentRequest $request, Post $post): JsonResponse
    {
        abort_if($post->status !== Post::STATUS_PUBLISHED, 404);

        $user = $request->user('sanctum');

        $comment = $post->comments()->create([
            'user_id' => $user?->id,
            'author_name' => $user ? $user->name : $request->validated('author_name'),
            'body' => $request->validated('body'),
            'is_approved' => false,
        ]);

        $comment->load('user');

        return (new CommentResource($comment))
            ->response()
            ->setStatusCode(201);
    }

    public function pending(): AnonymousResourceCollection
    {
        $this->authorize('viewPending', Comment::class);

        $comments = Comment::query()
            ->where('is_approved', false)
            ->with(['user', 'post'])
            ->latest()
            ->paginate(15);

        return CommentResource::collection($comments);
    }

    public function approve(Comment $comment): CommentResource
    {
        $this->authorize('approve', $comment);

        $comment->update(['is_approved' => true]);
        $comment->load(['user', 'post']);

        return new CommentResource($comment);
    }

    public function destroy(Comment $comment): JsonResponse
    {
        $this->authorize('delete', $comment);

        $comment->delete();

        return response()->json([
            'message' => 'Comment deleted successfully.',
        ]);
    }
}
