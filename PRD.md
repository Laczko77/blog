# PRD: Laravel Blog/CMS Admin felülettel (Laravel API + React)

## 1. Projekt áttekintés és cél
Egy modern, decoupled (API-alapú) Blog és Tartalomkezelő Rendszer (CMS), amely kifejezetten a **PHP Laravel + React full-stack** elvárásokat fedi le. Demonstrálja a tiszta Laravel architektúrát: Sanctum token alapú hitelesítés, Eloquent kapcsolatok (`with()` eager loading), Form Request validáció, Policy alapú jogosultságkezelés, API Resource-ok, kódformázás (Laravel Pint) és automatizált Feature tesztek.

---

## 2. Technológiai stack és könyvtárszerkezet
* **Backend:** PHP 8.3, aktuális Laravel (11.x / 12.x), MySQL 8
* **Autentikáció:** Laravel Sanctum (Personal Access Token API auth)
* **Kódminőség & Teszt:** Pest vagy PHPUnit (SQLite `:memory:` a CI-ban), Laravel Pint
* **Frontend:** React (Vite, TypeScript vagy modern JS, Axios / Fetch, React Router, Tailwind CSS)
* **DevOps:** Docker (PHP 8.3 Apache), Docker Compose, GitHub Actions (CI)

### Javasolt projektstruktúra
```text
laravel-blog-cms/
├── backend/                 # Laravel API projekt
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/Api/
│   │   │   ├── Requests/    # Form Request osztályok
│   │   │   └── Resources/   # API Resource-ok
│   │   ├── Models/          # User, Post, Category, Tag, Comment
│   │   └── Policies/        # PostPolicy, CommentPolicy
│   ├── database/
│   │   ├── factories/
│   │   ├── migrations/
│   │   └── seeders/
│   ├── tests/Feature/
│   └── Dockerfile
├── frontend/                # React (Vite) SPA
├── .github/workflows/ci.yml
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## 3. Adatbázis séma és Eloquent kapcsolatok

### Táblák és migrációk
1. **`users`**: `id`, `name`, `email` (unique), `password`, `role` (enum/string: `admin`, `author`, default: `author`), `timestamps`
2. **`categories`**: `id`, `name`, `slug` (unique), `timestamps`
3. **`tags`**: `id`, `name`, `slug` (unique), `timestamps`
4. **`posts`**:
   * `id`, `user_id` (FK -> `users`, cascadeOnDelete)
   * `category_id` (FK -> `categories`, nullOnDelete, nullable)
   * `title`, `slug` (unique), `body` (longText)
   * `cover_image` (string, nullable — storage útvonal)
   * `status` (enum/string: `draft`, `published`, default: `draft`)
   * `published_at` (timestamp, nullable), `timestamps`
5. **`post_tag`** (pivot tábla - many-to-many): `post_id`, `tag_id` (kompozit PK)
6. **`comments`**:
   * `id`, `post_id` (FK -> `posts`, cascadeOnDelete)
   * `user_id` (FK -> `users`, nullable — vagy `author_name` vendég kommenthez)
   * `body` (text)
   * `is_approved` (boolean, default: `false` — moderáláshoz)
   * `timestamps`

### Factory és Seeder (`DatabaseSeeder`)
* 1 `admin` (`admin@blog.test` / `password`), 2 `author` (`author@blog.test` / `password`).
* 5 kategória, 10 címke.
* 15–20 poszt véletlenszerű kategóriával, 2–3 címkével és kommentekkel (jóváhagyott és moderálásra váró vegyesen).

---

## 4. Funkcionális követelmények és üzleti szabályok

### 4.1. Hitelesítés és jogosultságok (Sanctum + Policies)
* Regisztráció, bejelentkezés (Sanctum Bearer token visszaadása), kijelentkezés (token visszavonása).
* **Policy szabályok (`PostPolicy`):**
  * **Fontos:** Tilos a jogosultságokat `if` ágakkal a Controllerbe írni! Kötelező a `Policy` + `$this->authorize()` / `Gate` használata.
  * `admin`: bármelyik posztot szerkesztheti, törölheti, és moderálhatja a kommenteket.
  * `author`: új posztot hozhat létre, de **csak a saját posztját** szerkesztheti és törölheti.

### 4.2. Posztok CRUD és borítókép feltöltés
* Publikus lista lapozással (`paginate(10)`), kereséssel (`?search=...` címben/szövegben), kategória és címke szűréssel.
* **N+1 elkerülése:** A listázásnál kötelező az `Eloquent::with(['user', 'category', 'tags'])` eager loading használata.
* **Borítókép:** `multipart/form-data` feltöltés, validálva (`image|mimes:jpg,png,webp|max:2048`), mentés a `public` diskre (`php artisan storage:link`).
* **Mass assignment védelem:** Minden modellen pontosan definiált `$fillable` tömb.

### 4.3. Kommentek és moderálás
* Bárki (vagy bejelentkezett felhasználó) írhat kommentet egy publikált poszthoz -> alapértelmezetten `is_approved = false`.
* A publikus poszt nézetben csak a jóváhagyott (`is_approved = true`) kommentek jelennek meg.
* `admin` jóváhagyhatja vagy törölheti a moderálásra váró kommenteket.

### 4.4. Validáció és Válaszformátum
* Minden írási végponthoz külön **Form Request** osztály (`StorePostRequest`, `UpdatePostRequest`, `StoreCommentRequest`).
* Minden API válasz egységes **API Resource** osztályon keresztül (`PostResource`, `CommentResource`, `UserResource`).

---

## 5. API Végpontok specifikációja
* **Auth:**
  * `POST /api/register`
  * `POST /api/login`
  * `POST /api/logout` (`auth:sanctum`)
  * `GET /api/me` (`auth:sanctum`)
* **Publikus olvasás:**
  * `GET /api/posts?search=&category=&tag=&page=1`
  * `GET /api/posts/{slug}`
  * `GET /api/categories` és `GET /api/tags`
* **Szerkesztői műveletek (`auth:sanctum`):**
  * `POST /api/posts`
  * `POST /api/posts/{post}` (vagy `PUT/PATCH`, fájlfeltöltésnél `_method=PUT`) — `PostPolicy::update`
  * `DELETE /api/posts/{post}` — `PostPolicy::delete`
* **Kommentek:**
  * `POST /api/posts/{post}/comments`
  * `GET /api/admin/comments/pending` (`admin`)
  * `PATCH /api/admin/comments/{comment}/approve` (`admin`)
  * `DELETE /api/admin/comments/{comment}` (`admin`)

---

## 6. Frontend specifikáció (React + Vite)
* **Publikus nézetek:**
  * Főoldal: poszt kártyák borítóképpel, keresőmező, kategória/címke szűrők, lapozó.
  * Poszt részletező oldal: teljes tartalom, címkék, jóváhagyott kommentek listája, új komment űrlap.
* **Auth nézetek:** Login és Regisztráció oldal (token tárolása és Axios interceptor).
* **Admin / Szerkesztői felület:**
  * Poszt lista (saját posztok `author`-nak, összes `admin`-nak).
  * Poszt létrehozó/szerkesztő űrlap (cím, szöveg, kategória select, címkék multi-select, borítókép feltöltés).
  * Komment moderációs fül (`admin` számára: Jóváhagyás / Törlés gombok).

---

## 7. Tesztelési követelmények (Pest / PHPUnit)
* SQLite memóriaadatbázis (`phpunit.xml`-ben `DB_CONNECTION=sqlite`, `DB_DATABASE=:memory:`).
* **Feature tesztek:**
  * Regisztráció, bejelentkezés, token működése.
  * Poszt létrehozása, listázása, keresése.
  * **Jogosultság teszt (kritikus):** Egy `author` NEM tudja módosítani vagy törölni egy másik `author` posztját (`403 Forbidden`), de az `admin` igen (`200 OK`).
  * Validációs hibák tesztelése (`422 Unprocessable Entity`).
  * Komment moderációs folyamat tesztelése.
* **Kódstílus:** `vendor/bin/pint --test` hiba nélkül lefut.

---

## 8. DevOps, Docker és CI/CD

### `backend/Dockerfile`
```dockerfile
FROM php:8.3-apache
RUN apt-get update && apt-get install -y libzip-dev unzip git \
    && docker-php-ext-install pdo_mysql zip \
    && a2enmod rewrite
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
ENV APACHE_DOCUMENT_ROOT=/var/www/html/public
RUN sed -ri -e 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' \
    /etc/apache2/sites-available/*.conf /etc/apache2/apache2.conf
WORKDIR /var/www/html
COPY . .
RUN composer install --no-dev --optimize-autoloader \
    && chown -R www-data:www-data storage bootstrap/cache
```

### `docker-compose.yml`
```yaml
services:
  app:
    build: ./backend
    ports:
      - "8000:80"
    env_file: ./backend/.env
    depends_on:
      db:
        condition: service_healthy

  db:
    image: mysql:8
    environment:
      MYSQL_DATABASE: blog
      MYSQL_USER: app
      MYSQL_PASSWORD: app
      MYSQL_ROOT_PASSWORD: root
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      interval: 5s
      retries: 10
```
*(A `.env`-ben `DB_HOST=db` legyen. Első indítás után: `docker compose exec app php artisan migrate --seed` és `php artisan storage:link`.)*

### `.github/workflows/ci.yml`
```yaml
name: CI
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: ./backend
    steps:
      - uses: actions/checkout@v4
      - uses: shivammathur/setup-php@v2
        with:
          php-version: '8.3'
          extensions: pdo_sqlite
          coverage: none
      - run: composer install --no-interaction --prefer-dist
      - run: cp .env.example .env && php artisan key:generate
      - run: vendor/bin/pint --test
      - run: php artisan test
```

---

## 9. Megvalósítási ütemterv (Antigravity fázisok)
1. **Fázis 1 (1. nap délelőtt):** Laravel inicializálás, migrációk, Eloquent modellek (`$fillable`, kapcsolatok), Factory + Seeder.
2. **Fázis 2 (1. nap délután):** Sanctum auth, API végpontok, Form Requestek, `PostPolicy` és `CommentPolicy`, API Resource-ok, borítókép feltöltés.
3. **Fázis 3 (2. nap délelőtt):** Feature tesztek (auth, CRUD, jogosultságok, moderálás), Laravel Pint futtatása.
4. **Fázis 4 (2. nap délután):** React (Vite) felület (publikus lista, keresés, login, szerkesztő űrlap, komment moderálás), Docker, CI, README.

---

## 10. README sablon, Ellenőrzőlista és Interjú fókuszpontok

### README kötelező elemei
1. Egy mondatos leírás + élő demó link + CI badge.
2. Képernyőkép vagy GIF a blogról és a szerkesztő felületről.
3. Tech stack.
4. Indítás (`docker compose up -d && docker compose exec app php artisan migrate --seed`).
5. Fő API végpontok + teszt admin/author fiókok.
6. Tesztek futtatása (`php artisan test`).
7. **Mit tanultam / architekturális döntések:** Eloquent N+1 megelőzése (`with()` eager loading), miért Policy és nem `if` a controllerben, mi a mass assignment védelem (`$fillable`).

### Készre jelentés ellenőrzőlista
- [ ] `docker compose up` tiszta gépen elindítja.
- [ ] A CI zöld (Pint + tesztek), és a badge a README tetején van.
- [ ] Vannak tesztek a jogosultságokra és hibaágakra is.
- [ ] Nincs jelszó vagy kulcs a repóban (`.env.example` van).
- [ ] Konvencionális commitok.
- [ ] A seed adattal azonnal kipróbálható az alkalmazás.