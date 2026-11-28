# Laravel Blog / CMS Admin felülettel (Laravel API + React)

![CI](https://github.com/Laczko77/blog/actions/workflows/ci.yml/badge.svg)

Decoupled, API-alapú Blog és Tartalomkezelő Rendszer (CMS) Laravel 13 backenddel (Sanctum token auth, Policy jogosultságkezelés, Form Request validáció, API Resource-ok) és React + TypeScript + Vite admin/publikus felülettel.

> **Élő demó:** Helyi futtatáskor a frontend a `http://localhost:5173`, a Laravel API pedig a `http://localhost:8000/api` címen érhető el.

---

## Tech stack

* **Backend:** PHP 8.3, Laravel 13, Laravel Sanctum (Personal Access Token), MySQL 8
* **Kódminőség & Teszt:** PHPUnit (SQLite `:memory:` a tesztekben és CI-ban), Laravel Pint
* **Frontend:** React 19, TypeScript, Vite, React Router, Axios, Tailwind CSS v4
* **DevOps & CI/CD:** Docker (`php:8.3-apache`, `nginx:alpine`, `mysql:8`), Docker Compose, GitHub Actions

---

## Indítás Dockerrel

1. Másold le a környezeti konfigurációs fájlokat (érzékeny kulcsok nincsenek a repóban):
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```
   *(Győződj meg róla, hogy a `backend/.env`-ben `DB_CONNECTION=mysql` és `DB_HOST=db` szerepel.)*

2. Konténerek építése és indítása:
   ```bash
   docker compose up -d --build
   ```

3. Első indítás után alkalmazáskulcs generálása, migráció + seed adatok betöltése és storage symlink létrehozása:
   ```bash
   docker compose exec app php artisan key:generate
   docker compose exec app php artisan migrate --seed
   docker compose exec app php artisan storage:link
   ```

4. Elérés böngészőben:
   * **Frontend (Publikus blog + Admin/Szerkesztői felület):** http://localhost:5173
   * **Backend API:** http://localhost:8000/api

### Seedelt teszt fiókok (`DatabaseSeeder`)

| Szerepkör | E-mail cím | Jelszó | Jogosultság |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@blog.test` | `password` | Minden poszt szerkesztése/törlése, kommentek moderálása |
| **Author** | `author@blog.test` | `password` | Saját posztok létrehozása, szerkesztése, törlése |
| **Author 2** | `author2@blog.test` | `password` | Saját posztok létrehozása, szerkesztése, törlése |

---

## Fő API végpontok

### Hitelesítés (`Sanctum`)
* `POST /api/register` – Regisztráció (`author` szerepkörrel) és Bearer token kiadása
* `POST /api/login` – Bejelentkezés és Bearer token kiadása
* `POST /api/logout` – Aktuális token visszavonása (`auth:sanctum`)
* `GET /api/me` – Bejelentkezett felhasználó adatai (`auth:sanctum`)

### Publikus olvasás és hozzászólás
* `GET /api/posts?search=&category=&tag=&page=1` – Publikált posztok lapozott listája (`10` elem/oldal)
* `GET /api/posts/{slug}` – Publikált poszt részletei jóváhagyott kommentekkel
* `GET /api/categories` – Kategóriák listája
* `GET /api/tags` – Címkék listája
* `POST /api/posts/{post}/comments` – Új komment beküldése (`is_approved = false`)

### Szerkesztői és admin műveletek (`auth:sanctum`)
* `GET /api/admin/posts` – Szerkesztői lista (`author`: saját posztok, `admin`: összes poszt)
* `GET /api/admin/posts/{post}` – Poszt részletei szerkesztéshez (`PostPolicy::view`)
* `POST /api/posts` – Új poszt létrehozása borítóképpel (`PostPolicy::create`)
* `PUT|PATCH|POST /api/posts/{post}` – Poszt módosítása, `_method=PUT` fájlfeltöltéssel (`PostPolicy::update`)
* `DELETE /api/posts/{post}` – Poszt törlése (`PostPolicy::delete`)
* `GET /api/admin/comments/pending` – Moderálásra váró kommentek (`CommentPolicy::viewPending`)
* `PATCH /api/admin/comments/{comment}/approve` – Komment jóváhagyása (`CommentPolicy::approve`)
* `DELETE /api/admin/comments/{comment}` – Komment törlése (`CommentPolicy::delete`)

---

## Tesztek és kódformázás futtatása

A tesztek SQLite `:memory:` adatbázist használnak (`backend/phpunit.xml`), így külső adatbázis nélkül is gyorsan futtathatók:

```bash
cd backend
vendor/bin/pint --test
php artisan test
```

---

## Mit tanultam / miért így építettem fel

Ebben a projektben arra figyeltem, hogy a backend átlátható maradjon és a tipikus biztonsági vagy teljesítménybeli hibákat már tervezéskor elkerüljem:

* **N+1 lekérdezések kivédése (`with()`):** Ha egy listában van 10 poszt, és mindegyikhez külön kérdezném le a szerzőt, a kategóriát meg a címkéket, az rengeteg felesleges SQL lekérdezést okozna. Ezért a posztlistáknál előre betöltöm őket a `Post::with(['user', 'category', 'tags'])` segítségével, a poszt oldalán pedig az `approvedComments.user` kapcsolattal, így pár lekérdezésből megvan az egész válasz.
* **Policy-k a controllerben lévő `if`-ek helyett:** Eleinte egyszerűbbnek tűnhet a controllerbe beírni, hogy ki admin vagy ki a poszt szerzője, de több végpontnál hamar szétfolyik a jogosultságkezelés. Inkább külön `PostPolicy` és `CommentPolicy` osztályokba tettem a szabályokat, a controllerekben pedig csak egy `$this->authorize(...)` hívás van. Így egy helyen látszik, ki mit tehet, és a tesztekben (`403` vs `200`) is könnyű ellenőrizni.
* **Biztonságos adatmentés (`$fillable` + `validated()`):** Minden modellen pontosan megadtam a `$fillable` mezőket, a controllerekben pedig sosem használok `$request->all()` hívást, csak a Form Request által megszűrt `validated()` adatokat. A `role` (`author`) és az `is_approved` (`false`) mezőket külön, kódból állítom be, így egy módosított kéréssel sem lehet admint csinálni magadból vagy azonnal látható kommentet küldeni.
* **Validáció és JSON kimenet szétválasztása:** A szabályokat a Form Request osztályokba (`StorePostRequest`, `UpdatePostRequest`, `StoreCommentRequest`), a válaszok formázását pedig az API Resource-okba (`PostResource`, `CommentResource`, `UserResource`) szerveztem ki. Így a controllerek rövidek maradtak, a frontend pedig mindig ugyanabban a formátumban kapja meg az adatokat.
* **Fájlfeltöltés poszt szerkesztésnél (`_method=PUT`):** Érdekes gyakorlati tapasztalat volt, hogy `multipart/form-data` küldésnél a PHP a `PUT` kérésekből nem olvassa ki rendesen a feltöltött fájlokat. Emiatt szerkesztéskor a React frontend `POST`-tal küldi el a `FormData`-t egy `_method=PUT` mezővel, amit a Laravel gond nélkül `PUT`-ként kezel.
