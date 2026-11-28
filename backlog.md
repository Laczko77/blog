# Fejlesztési Backlog – Laravel Blog/CMS (Laravel API + React)

Ez a backlog a [PRD.md](./PRD.md) követelményei és a javasolt 4 fázisos ütemterv alapján készült. Minden feladatnál jelölve van a prioritás, az elfogadási kritériumok és az ellenőrzési szempontok.

> **Jelmagyarázat:** `[ ]` Nyitott | `[~]` Folyamatban | `[x]` Kész  
> **Prioritás:** `P0` (Kritikus / Blocker) | `P1` (Magas / Core) | `P2` (Közepes / Nice-to-have)

---

## Projekt állapot áttekintő

| Fázis | Tartalom | Státusz |
| :--- | :--- | :--- |
| **1. Fázis** | Alapozás, adatbázis séma, modellek, factory-k és seeder | Kész |
| **2. Fázis** | Backend API, Sanctum auth, Policy-k, Form Requestek, Resource-ok, fájlfeltöltés | Kész |
| **3. Fázis** | Automatizált Feature tesztek (Pest/PHPUnit) és Laravel Pint | Kész |
| **4. Fázis** | React + Vite frontend, Docker, GitHub Actions CI és README | Kész |

---

## 1. Fázis – Alapozás, adatbázis séma és Eloquent modellek

### Epic 1.1: Laravel projekt inicializálása és alapkonfiguráció
- [x] **BL-101** `[P0]` Laravel API projekt létrehozása a `backend/` mappában
  - Aktuális Laravel (11.x / 12.x) telepítése PHP 8.3 környezethez.
  - Laravel Sanctum telepítése és API routing (`routes/api.php`) engedélyezése (`install:api`).
  - CORS beállítása a `frontend/` SPA eléréséhez.
  - `.env.example` karbantartása (érzékeny kulcsok nélkül, `DB_HOST=db` Dockerhez előkészítve).
  - Storage symlink előkészítése (`php artisan storage:link`).

### Epic 1.2: Adatbázis migrációk
- [x] **BL-102** `[P0]` `users` tábla bővítése
  - Mezők: `id`, `name`, `email` (unique), `password`, `role` (`admin`, `author`, default: `author`), `timestamps`.
- [x] **BL-103** `[P0]` `categories` és `tags` táblák migrációja
  - `categories`: `id`, `name`, `slug` (unique), `timestamps`.
  - `tags`: `id`, `name`, `slug` (unique), `timestamps`.
- [x] **BL-104** `[P0]` `posts` és `post_tag` pivot tábla migrációja
  - `posts`: `id`, `user_id` (FK -> `users`, `cascadeOnDelete`), `category_id` (FK -> `categories`, `nullOnDelete`, nullable), `title`, `slug` (unique), `body` (`longText`), `cover_image` (string, nullable), `status` (`draft`, `published`, default: `draft`), `published_at` (timestamp, nullable), `timestamps`.
  - `post_tag`: `post_id`, `tag_id` kompozit elsődleges kulccsal (`cascadeOnDelete`).
- [x] **BL-105** `[P0]` `comments` tábla migrációja
  - Mezők: `id`, `post_id` (FK -> `posts`, `cascadeOnDelete`), `user_id` (FK -> `users`, nullable), `author_name` (string, nullable — vendég kommentekhez), `body` (`text`), `is_approved` (boolean, default: `false`), `timestamps`.

### Epic 1.3: Eloquent modellek, kapcsolatok és mass assignment védelem
- [x] **BL-106** `[P0]` Modellek (`User`, `Post`, `Category`, `Tag`, `Comment`) kialakítása
  - Minden modellen pontosan definiált `$fillable` tömb (mass assignment védelem).
  - `casts()` beállítása (`password` hashed, `published_at` datetime, `is_approved` boolean).
  - Eloquent kapcsolatok:
    - `User`: `hasMany(Post)`, `hasMany(Comment)` + segédmetódus (pl. `isAdmin()`).
    - `Post`: `belongsTo(User)`, `belongsTo(Category)`, `belongsToMany(Tag)`, `hasMany(Comment)`.
    - `Category`: `hasMany(Post)`.
    - `Tag`: `belongsToMany(Post)`.
    - `Comment`: `belongsTo(Post)`, `belongsTo(User)`.

### Epic 1.4: Factory-k és Seeder (`DatabaseSeeder`)
- [x] **BL-107** `[P1]` Factory osztályok létrehozása (`UserFactory`, `CategoryFactory`, `TagFactory`, `PostFactory`, `CommentFactory`)
- [x] **BL-108** `[P1]` `DatabaseSeeder` összeállítása tesztadatokkal
  - 1 `admin` (`admin@blog.test` / `password`), 2 `author` (pl. `author@blog.test` / `password`).
  - 5 kategória, 10 címke.
  - 15–20 poszt véletlenszerű kategóriával, 2–3 csatolt címkével, valamint vegyesen jóváhagyott (`is_approved = true`) és moderálásra váró (`is_approved = false`) kommentekkel.
  - **Elfogadási kritérium:** `php artisan migrate:fresh --seed` hiba nélkül lefut, és a teljes alkalmazás azonnal kipróbálható adatokkal.

---

## 2. Fázis – Backend API, Hitelesítés, Jogosultságok és Fájlfeltöltés

### Epic 2.1: Sanctum hitelesítés
- [x] **BL-201** `[P0]` Auth Form Requestek és `UserResource` létrehozása
  - `RegisterRequest`, `LoginRequest`.
  - `UserResource` (jelszó és érzékeny mezők nélkül: `id`, `name`, `email`, `role`, `created_at`).
- [x] **BL-202** `[P0]` `AuthController` és végpontok megvalósítása
  - `POST /api/register` – regisztráció (alapértelmezett `author` szerepkörrel) + token visszaadása.
  - `POST /api/login` – hitelesítés + Sanctum Personal Access Token (`Bearer`) visszaadása.
  - `POST /api/logout` (`auth:sanctum`) – aktuális token visszavonása.
  - `GET /api/me` (`auth:sanctum`) – bejelentkezett felhasználó adatai `UserResource`-on keresztül.

### Epic 2.2: Policy-k és jogosultságkezelés
- [x] **BL-203** `[P0]` `PostPolicy` és `CommentPolicy` megvalósítása
  - **Szabály:** Tilos a jogosultságokat `if` ágakkal a Controllerben kezelni! Kötelező a `Policy` + `$this->authorize()` / `Gate` / `can` middleware használata.
  - `PostPolicy`:
    - `admin`: bármelyik posztot megtekintheti (draftot is), szerkesztheti és törölheti.
    - `author`: létrehozhat új posztot, de **csak a saját** posztját szerkesztheti és törölheti.
  - `CommentPolicy`:
    - `admin`: listázhatja a függő kommenteket, jóváhagyhat és törölhet kommenteket.

### Epic 2.3: API Resource-ok és Form Requestek
- [x] **BL-204** `[P0]` API Resource osztályok elkészítése
  - `CategoryResource`, `TagResource`, `CommentResource`, `PostResource`.
  - Feltételes relációbetöltés (`$this->whenLoaded(...)`), borítókép publikus URL előállítása (`Storage::url(...)`).
- [x] **BL-205** `[P0]` Poszt és Komment Form Request osztályok
  - `StorePostRequest`: `title`, `slug` (egyedi vagy automatikusan generált), `body`, `category_id`, `tags` (tömb), `status` (`draft|published`), `cover_image` (`nullable|image|mimes:jpg,png,webp|max:2048`).
  - `UpdatePostRequest`: fenti mezők frissítési szabályai (pl. `slug` unique figyelmen kívül hagyása az aktuális posztnál).
  - `StoreCommentRequest`: `body` (kötelező), `author_name` (vendég komment esetén kötelező, ha nincs bejelentkezett user).

### Epic 2.4: Publikus és szerkesztői Poszt végpontok
- [x] **BL-206** `[P0]` Publikus olvasási végpontok (`PostController`, `CategoryController`, `TagController`)
  - `GET /api/posts?search=&category=&tag=&page=1`:
    - Csak `published` státuszú posztok.
    - Lapozás: `paginate(10)`.
    - Szűrés: `?search=` (címben és tartalomban), `?category=` (slug vagy id), `?tag=` (slug vagy id).
    - **Kötelező N+1 védelem:** `Post::with(['user', 'category', 'tags'])` eager loading.
  - `GET /api/posts/{slug}`:
    - Publikált poszt részletei relációkkal és **csak a jóváhagyott** (`is_approved = true`) kommentekkel.
  - `GET /api/categories` és `GET /api/tags`.
- [x] **BL-207** `[P0]` Szerkesztői Poszt CRUD végpontok (`auth:sanctum`)
  - Szerkesztői posztlista végpont (pl. `GET /api/admin/posts` vagy szűrt lista): `author`-nak csak a saját posztjai, `admin`-nak az összes (draft + published).
  - `POST /api/posts`: új poszt létrehozása, címkék szinkronizálása (`sync()`), `published_at` automatikus beállítása publikáláskor, borítókép mentése `public` diskre.
  - `POST /api/posts/{post}` (és `PUT`/`PATCH`, `multipart/form-data` esetén `_method=PUT` támogatással): `PostPolicy::update` ellenőrzés, borítókép cseréje (régi kép törlése).
  - `DELETE /api/posts/{post}`: `PostPolicy::delete` ellenőrzés, borítókép takarítása.

### Epic 2.5: Kommentek és moderációs végpontok
- [x] **BL-208** `[P0]` Komment beküldés és admin moderáció (`CommentController`)
  - `POST /api/posts/{post}/comments`: publikált poszthoz komment írása (vendég vagy bejelentkezett felhasználó), mentés `is_approved = false` értékkel.
  - `GET /api/admin/comments/pending` (`auth:sanctum` + `admin`): moderálásra váró (`is_approved = false`) kommentek listája poszt és szerző adatokkal.
  - `PATCH /api/admin/comments/{comment}/approve` (`auth:sanctum` + `admin`): `is_approved = true` beállítása `CommentPolicy` használatával.
  - `DELETE /api/admin/comments/{comment}` (`auth:sanctum` + `admin`): komment törlése `CommentPolicy` használatával.

---

## 3. Fázis – Automatizált tesztek és Kódminőség

### Epic 3.1: Tesztkörnyezet és Feature tesztek (Pest / PHPUnit)
- [x] **BL-301** `[P0]` `phpunit.xml` konfigurálása memóriaadatbázishoz
  - `DB_CONNECTION=sqlite` és `DB_DATABASE=:memory:` beállítása, hogy a tesztek gyorsan és izoláltan fussanak a CI-ban is.
- [x] **BL-302** `[P0]` Hitelesítési Feature tesztek (`AuthTest`)
  - Regisztráció (`201`), bejelentkezés tokennel (`200`), `/api/me` elérése tokennel (`200`) és token nélkül (`401`), kijelentkezés után token érvénytelenné tétele.
- [x] **BL-303** `[P0]` Posztok CRUD, keresés és fájlfeltöltés tesztek (`PostTest`)
  - Publikus lista lapozása (`10` elem/oldal), `draft` posztok elrejtése publikus nézetben.
  - Keresés (`?search=...`), kategória (`?category=...`) és címke (`?tag=...`) szűrés működése.
  - Poszt létrehozása borítóképpel (`Storage::fake('public')`), módosítása, törlése.
  - Validációs hibaágak ellenőrzése (`422 Unprocessable Entity`, pl. hiányzó cím, hibás fájltípus vagy 2 MB feletti kép).
- [x] **BL-304** `[P0]` Jogosultsági Feature tesztek – **Kritikus** (`PostAuthorizationTest`)
  - `author` létrehozhat saját posztot (`201`) és szerkesztheti/törölheti azt (`200`).
  - `author` **NEM** módosíthatja és **NEM** törölheti más `author` posztját (`403 Forbidden`).
  - `admin` bármelyik `author` posztját módosíthatja és törölheti (`200 OK`).
  - Nem bejelentkezett felhasználó (`401 Unauthorized`).
- [x] **BL-305** `[P0]` Komment és moderációs Feature tesztek (`CommentModerationTest`)
  - Új komment alapértelmezetten `is_approved = false`, és nem jelenik meg a `GET /api/posts/{slug}` válaszban.
  - `author` / vendég nem fér hozzá a moderációs végpontokhoz (`403` / `401`).
  - `admin` listázni tudja a függő kommenteket, jóvá tudja hagyni (`PATCH .../approve`), ami után megjelenik a posztnál, valamint törölni tudja (`DELETE`).

### Epic 3.2: Kódminőség (Laravel Pint)
- [x] **BL-306** `[P1]` Kódformázás ellenőrzése Laravel Pinttel
  - `vendor/bin/pint` futtatása a backend kódbázison.
  - **Elfogadási kritérium:** `vendor/bin/pint --test` és `php artisan test` 100%-osan hiba nélkül lefut.

---

## 4. Fázis – Frontend (React + Vite), DevOps, CI/CD és Dokumentáció

### Epic 4.1: Frontend alapok és Hitelesítés (`frontend/`)
- [x] **BL-401** `[P0]` React + Vite projekt inicializálása
  - Vite (TypeScript vagy modern JS), Tailwind CSS, React Router, Axios telepítése és konfigurálása.
  - Környezeti változó (`VITE_API_URL`) beállítása a Laravel API eléréséhez.
- [x] **BL-402** `[P0]` API kliens (Axios interceptor) és Auth állapotkezelés
  - Token tárolása (`localStorage`) és automatikus `Authorization: Bearer <token>` csatolás Axios request interceptorral.
  - `401 Unauthorized` válasz kezelése response interceptorban.
  - `AuthContext` (`/api/me` betöltése induláskor, `login`, `register`, `logout` műveletek).
- [x] **BL-403** `[P1]` Login és Regisztráció oldalak + Navigációs fejléc
  - Bejelentkezés (`/login`) és regisztráció (`/register`) űrlap validációs hibaüzenetek megjelenítésével (`422`).
  - Dinamikus navigáció: belépés állapotától és szerepkörtől (`admin` / `author`) függő menüpontok.

### Epic 4.2: Publikus blog nézetek
- [x] **BL-404** `[P0]` Főoldal – Posztlista, keresés, szűrés és lapozás
  - Poszt kártyák (borítókép, cím, rövid kivonat, kategória, címkék, szerző, dátum).
  - Keresőmező (`search`), kategória és címke szűrők (`/api/categories`, `/api/tags`).
  - Lapozó komponens (10 poszt/oldal).
- [x] **BL-405** `[P0]` Poszt részletező oldal (`/posts/:slug`)
  - Teljes poszttartalom, borítókép, kategória és címkék megjelenítése.
  - Jóváhagyott kommentek listája.
  - Új komment beküldő űrlap (siker esetén visszajelzés, hogy a komment moderálásra vár).

### Epic 4.3: Admin / Szerkesztői felület
- [x] **BL-406** `[P0]` Védett szerkesztői útvonalak és Poszt kezelő táblázat (`/admin/posts`)
  - Csak bejelentkezett (`author`, `admin`) felhasználóknak elérhető.
  - `author` csak a saját posztjait, `admin` az összes posztot látja (státusszal: `draft` / `published`).
  - Szerkesztés és Törlés műveletek megerősítéssel.
- [x] **BL-407** `[P0]` Poszt létrehozó és szerkesztő űrlap
  - Mezők: cím, szöveg (`body`), kategória `select`, címkék `multi-select`, státusz (`draft` / `published`), borítókép feltöltés előnézettel.
  - `multipart/form-data` küldés (szerkesztésnél `_method=PUT` használatával).
  - Backend validációs hibák (`422`) mezőszintű megjelenítése.
- [x] **BL-408** `[P0]` Komment moderációs fül (`/admin/comments`, csak `admin`)
  - Függő kommentek listázása (komment szöveg, szerző, érintett poszt).
  - **Jóváhagyás** és **Törlés** gombok azonnali listafrissítéssel.

### Epic 4.4: DevOps, Docker és GitHub Actions CI
- [x] **BL-409** `[P1]` `backend/Dockerfile` és `docker-compose.yml` létrehozása
  - `backend/Dockerfile`: `php:8.3-apache`, `pdo_mysql`, `zip`, `a2enmod rewrite`, Composer, `APACHE_DOCUMENT_ROOT=/var/www/html/public`, `www-data` jogosultságok.
  - `docker-compose.yml`: `app` (8000:80) és `db` (`mysql:8`, `healthcheck` konfigurációval), valamint opcionálisan a frontend futtatásához szükséges beállítások dokumentálása.
  - Tiszta gépen való indítás ellenőrzése (`docker compose up -d`, `migrate --seed`, `storage:link`).
- [x] **BL-410** `[P1]` `.github/workflows/ci.yml` beállítása
  - Trigger: `push`, `pull_request`.
  - PHP 8.3 (`pdo_sqlite`), `composer install`, `.env` előkészítés + `key:generate`.
  - `vendor/bin/pint --test` és `php artisan test` futtatása.

### Epic 4.5: Dokumentáció és Végső ellenőrzés
- [x] **BL-411** `[P1]` `README.md` összeállítása a PRD alapján
  - Egy mondatos leírás + élő demó link (ha van) + CI badge a tetején.
  - Képernyőkép vagy GIF a publikus blogról és a szerkesztő felületről.
  - Tech stack összefoglaló.
  - Indítási lépések (`docker compose up -d && docker compose exec app php artisan migrate --seed`).
  - Fő API végpontok + teszt `admin` / `author` fiókok adatai.
  - Tesztek futtatása (`php artisan test`).
  - **Mit tanultam / architekturális döntések:** Eloquent N+1 megelőzése (`with()`), miért `Policy` és nem `if` a controllerben, mass assignment védelem (`$fillable`).

---

## Készre jelentés ellenőrzőlista (Release Checklist)

- [x] `docker compose up` tiszta gépen hiba nélkül elindítja a környezetet.
- [ ] A GitHub Actions CI zöld (`Pint` + `Feature` tesztek), és a CI badge a `README.md` tetején van.
- [x] Vannak automatizált tesztek a jogosultságokra (`403` / `200`) és validációs hibaágakra (`422`) is.
- [x] Nincs jelszó, API kulcs vagy `.env` fájl a repóban (`.env.example` van).
- [ ] Konvencionális commit üzenetek (`feat:`, `fix:`, `test:`, `chore:`, `docs:`) használata végig a fejlesztés során.
- [x] A seed adattal azonnal kipróbálható az alkalmazás.
