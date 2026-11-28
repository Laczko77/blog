<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Comment;
use App\Models\Post;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $admin = User::create([
            'name' => 'Admin User',
            'email' => 'admin@blog.test',
            'email_verified_at' => now(),
            'password' => 'password',
            'role' => User::ROLE_ADMIN,
        ]);

        $authorOne = User::create([
            'name' => 'Author One',
            'email' => 'author@blog.test',
            'email_verified_at' => now(),
            'password' => 'password',
            'role' => User::ROLE_AUTHOR,
        ]);

        $authorTwo = User::create([
            'name' => 'Author Two',
            'email' => 'author2@blog.test',
            'email_verified_at' => now(),
            'password' => 'password',
            'role' => User::ROLE_AUTHOR,
        ]);

        $authors = [$authorOne, $authorTwo];
        $allUsers = [$admin, $authorOne, $authorTwo];

        $categories = collect([
            'Laravel',
            'React',
            'DevOps',
            'Architecture',
            'Testing',
        ])->map(fn (string $name) => Category::create([
            'name' => $name,
            'slug' => Str::slug($name),
        ]));

        $tags = collect([
            'PHP 8.3',
            'Sanctum',
            'Eloquent',
            'TypeScript',
            'Vite',
            'Tailwind CSS',
            'Docker',
            'MySQL',
            'REST API',
            'CI/CD',
        ])->map(fn (string $name) => Tag::create([
            'name' => $name,
            'slug' => Str::slug($name),
        ]));

        $topics = [
            'Laravel Sanctum token alapú hitelesítés React SPA-hoz',
            'Eloquent N+1 lekérdezések megelőzése eager loadinggal',
            'Policy alapú jogosultságkezelés tiszta Laravel architektúrában',
            'Form Request validáció és API Resource-ok gyakorlati használata',
            'Mass assignment védelem és $fillable mezők tervezése',
            'React Router védett útvonalak és Axios interceptorok',
            'Tailwind CSS v4 beállítása Vite és TypeScript környezetben',
            'Docker Compose környezet PHP 8.3 Apache és MySQL 8 alapokon',
            'GitHub Actions CI pipeline Laravel Pint és PHPUnit tesztekkel',
            'Borítóképek biztonságos feltöltése és kezelése Laravel Storage-dzsal',
            'Komment moderációs munkafolyamat tervezése REST API-ban',
            'Lapozás, keresés és többdimenziós szűrés Eloquent scope-okkal',
            'SQLite memóriaadatbázis használata gyors Feature tesztekhez',
            'Tiszta hibakezelés és 422 validációs válaszok megjelenítése frontend oldalon',
            'Decoupled CMS felépítése Laravel API és React klienssel',
            'Piszkozat: Készülő cikk a cache stratégiákról',
            'Piszkozat: Haladó Eloquent lekérdezés-optimalizálás',
            'Piszkozat: Zero-downtime deploy Dockerrel',
        ];

        $guestNames = ['Kiss Péter', 'Nagy Anna', 'Szabó Dávid', 'Tóth Eszter'];

        foreach ($topics as $index => $title) {
            $isDraft = $index >= 15;
            $author = $authors[$index % count($authors)];
            $category = $categories[$index % $categories->count()];

            $post = Post::create([
                'user_id' => $author->id,
                'category_id' => $category->id,
                'title' => $title,
                'slug' => Str::slug($title),
                'body' => implode("\n\n", [
                    "{$title} – részletes gyakorlati útmutató és tervezési szempontok a modern full-stack fejlesztésben.",
                    'A tiszta rétegzett felépítés segít abban, hogy a hitelesítés, a validáció és a jogosultságkezelés külön-külön is jól tesztelhető maradjon.',
                    'A seedelt adatok segítségével azonnal kipróbálható a keresés, a kategória- és címkeszűrés, valamint az admin moderációs folyamat.',
                ]),
                'cover_image' => null,
                'status' => $isDraft ? Post::STATUS_DRAFT : Post::STATUS_PUBLISHED,
                'published_at' => $isDraft ? null : now()->subDays(15 - $index),
            ]);

            $tagCount = 2 + ($index % 2);
            $post->tags()->attach($tags->random($tagCount)->pluck('id'));

            if (! $isDraft) {
                $commentCount = 2 + ($index % 2);
                for ($c = 0; $c < $commentCount; $c++) {
                    $useRegisteredUser = ($index + $c) % 2 === 0;
                    $commentUser = $useRegisteredUser ? $allUsers[($index + $c) % count($allUsers)] : null;

                    Comment::create([
                        'post_id' => $post->id,
                        'user_id' => $commentUser?->id,
                        'author_name' => $commentUser ? $commentUser->name : $guestNames[($index + $c) % count($guestNames)],
                        'body' => $c % 2 === 0
                            ? 'Nagyon hasznos összefoglaló, jól követhetők a példák!'
                            : 'Moderálásra váró kérdés: hogyan érdemes ezt éles környezetben skálázni?',
                        'is_approved' => $c % 2 === 0,
                    ]);
                }
            }
        }
    }
}
