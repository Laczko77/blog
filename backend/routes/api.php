<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CommentController;
use App\Http\Controllers\Api\PostController;
use App\Http\Controllers\Api\TagController;
use Illuminate\Support\Facades\Route;

// Authentication
Route::middleware('throttle:auth')->group(function (): void {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});

// Public reading & guest/user commenting
Route::get('/posts', [PostController::class, 'index']);
Route::get('/posts/{slug}', [PostController::class, 'show']);
Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/tags', [TagController::class, 'index']);
Route::post('/posts/{post}/comments', [CommentController::class, 'store'])
    ->middleware('throttle:comments');

// Authenticated editorial & admin routes
Route::middleware('auth:sanctum')->group(function (): void {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    // Editorial post management (PostPolicy enforced in controller)
    Route::get('/admin/posts', [PostController::class, 'adminIndex']);
    Route::get('/admin/posts/{post}', [PostController::class, 'adminShow']);
    Route::post('/posts', [PostController::class, 'store']);
    Route::match(['put', 'patch', 'post'], '/posts/{post}', [PostController::class, 'update']);
    Route::delete('/posts/{post}', [PostController::class, 'destroy']);

    // Comment moderation (CommentPolicy enforced in controller)
    Route::get('/admin/comments/pending', [CommentController::class, 'pending']);
    Route::patch('/admin/comments/{comment}/approve', [CommentController::class, 'approve']);
    Route::delete('/admin/comments/{comment}', [CommentController::class, 'destroy']);
});
