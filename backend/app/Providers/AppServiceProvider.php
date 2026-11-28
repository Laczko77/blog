<?php

namespace App\Providers;

use App\Models\Comment;
use App\Models\Post;
use App\Policies\CommentPolicy;
use App\Policies\PostPolicy;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Gate::policy(Post::class, PostPolicy::class);
        Gate::policy(Comment::class, CommentPolicy::class);

        RateLimiter::for('auth', function (Request $request): array {
            $email = is_string($request->input('email')) ? strtolower(trim($request->input('email'))) : '';
            $limits = [Limit::perMinute(10)->by($request->ip())];

            if ($email !== '') {
                $limits[] = Limit::perMinute(5)->by($email.'|'.$request->ip());
            }

            return $limits;
        });

        RateLimiter::for('comments', function (Request $request): Limit {
            return Limit::perMinute(10)->by($request->user('sanctum')?->id ?: $request->ip());
        });
    }
}
