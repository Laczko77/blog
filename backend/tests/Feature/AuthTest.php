<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_register_and_receives_author_role_and_token(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'New Author',
            'email' => 'new@blog.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertCreated()
            ->assertJsonStructure([
                'user' => ['id', 'name', 'email', 'role', 'created_at'],
                'token',
            ])
            ->assertJsonPath('user.email', 'new@blog.test')
            ->assertJsonPath('user.role', User::ROLE_AUTHOR);

        $this->assertDatabaseHas('users', [
            'email' => 'new@blog.test',
            'role' => User::ROLE_AUTHOR,
        ]);
    }

    public function test_register_validation_errors_return_422(): void
    {
        User::factory()->create(['email' => 'taken@blog.test']);

        $response = $this->postJson('/api/register', [
            'name' => '',
            'email' => 'taken@blog.test',
            'password' => 'short',
            'password_confirmation' => 'mismatch',
        ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'email', 'password']);
    }

    public function test_user_can_login_fetch_me_and_logout(): void
    {
        $user = User::factory()->author()->create([
            'email' => 'author@blog.test',
            'password' => 'password',
        ]);

        $loginResponse = $this->postJson('/api/login', [
            'email' => 'author@blog.test',
            'password' => 'password',
        ]);

        $loginResponse->assertOk()
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonStructure(['user', 'token']);

        $token = $loginResponse->json('token');

        $this->withToken($token)
            ->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'author@blog.test');

        $this->withToken($token)
            ->postJson('/api/logout')
            ->assertOk();

        $this->assertDatabaseCount('personal_access_tokens', 0);

        $this->app['auth']->forgetGuards();

        $this->withToken($token)
            ->getJson('/api/me')
            ->assertUnauthorized();
    }

    public function test_login_with_invalid_credentials_returns_422(): void
    {
        User::factory()->create([
            'email' => 'author@blog.test',
            'password' => 'secret123',
        ]);

        $this->postJson('/api/login', [
            'email' => 'author@blog.test',
            'password' => 'wrong-password',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }

    public function test_me_requires_authentication(): void
    {
        $this->getJson('/api/me')->assertUnauthorized();
    }

    public function test_login_is_rate_limited_after_too_many_attempts(): void
    {
        User::factory()->create([
            'email' => 'author@blog.test',
            'password' => 'secret123',
        ]);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/login', [
                'email' => 'author@blog.test',
                'password' => 'wrong-password',
            ])->assertUnprocessable();
        }

        $this->postJson('/api/login', [
            'email' => 'author@blog.test',
            'password' => 'wrong-password',
        ])->assertTooManyRequests();
    }

    public function test_expired_sanctum_token_is_rejected(): void
    {
        User::factory()->create([
            'email' => 'author@blog.test',
            'password' => 'secret123',
        ]);

        $token = $this->postJson('/api/login', [
            'email' => 'author@blog.test',
            'password' => 'secret123',
        ])->assertOk()->json('token');

        $expiration = (int) config('sanctum.expiration');
        $this->travel($expiration + 1)->minutes();
        $this->app['auth']->forgetGuards();

        $this->withToken($token)
            ->getJson('/api/me')
            ->assertUnauthorized();
    }
}
