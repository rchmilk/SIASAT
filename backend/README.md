# Backend SIASAT (Laravel REST API)

Petunjuk lengkap ada pada [README utama](../README.md).

```bash
composer install
copy .env.example .env
php artisan key:generate
php artisan migrate:fresh --seed
php artisan storage:link
php artisan serve --port=8000
```

Dokumentasi endpoint: [`../docs/API.md`](../docs/API.md).
