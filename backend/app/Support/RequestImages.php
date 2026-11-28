<?php

namespace App\Support;

use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;

/**
 * تصویرهای درخواست — روی دیسک، نه داخل دیتابیس.
 *
 * قبلاً هر تصویر به‌صورت base64 داخل ستون JSON ذخیره می‌شد. نتیجه‌اش این بود
 * که هر `GET /api/requests/{id}` چند مگابایت می‌شد و روی اینترنت موبایل از
 * timeout کلاینت رد می‌کرد؛ کاربر فقط اسپینر و بعد خطا می‌دید. ضمناً همان
 * ستون‌های سنگین باعث «Out of sort memory» در مرتب‌سازی لیست‌ها می‌شدند.
 *
 * حالا فایل روی دیسک می‌نشیند و در ستون فقط یک نشانگر کوتاه می‌ماند:
 *     file:{requestId}/{uuid}.{ext}
 * و در پاسخ API به یک URL امضاشده‌ی موقت تبدیل می‌شود تا تگ <img> بدون
 * هدر Authorization بتواند آن را بگیرد.
 */
class RequestImages
{
    private const DISK = 'local';
    private const DIR = 'request-images';
    private const PREFIX = 'file:';

    /** عمر لینک امضاشده — به‌اندازه‌ی کافی بلند برای یک جلسه‌ی کاری */
    private const TTL_DAYS = 3;

    private const EXT = [
        'image/jpeg' => 'jpg',
        'image/jpg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
        'image/gif' => 'gif',
        'image/heic' => 'heic',
    ];

    private const MIME = [
        'jpg' => 'image/jpeg',
        'png' => 'image/png',
        'webp' => 'image/webp',
        'gif' => 'image/gif',
        'heic' => 'image/heic',
    ];

    /**
     * ورودی‌های خام (data-URL ـه base64) را روی دیسک می‌نویسد و آرایه‌ی
     * نشانگرها را برمی‌گرداند. هر ورودی‌ای که data-URL نباشد دست‌نخورده
     * رد می‌شود تا ردیف‌های قدیمی از کار نیفتند.
     */
    public static function store(int $requestId, array $images): array
    {
        $out = [];

        foreach ($images as $img) {
            if (! is_string($img) || ! str_starts_with($img, 'data:')) {
                $out[] = $img;
                continue;
            }

            /*
             * فقط data-URL ـهای base64 منتقل می‌شوند. هر چیز دیگری — مثل
             * data:image/svg+xml که URL-encode است — دست‌نخورده می‌ماند؛
             * نباید به‌خاطر منتقل‌نشدن، تصویری از بین برود.
             */
            if (! preg_match('#^data:([a-zA-Z0-9.+/-]+)(?:;[^,;]*)*;base64,(.+)$#s', $img, $m)) {
                $out[] = $img;
                continue;
            }

            $binary = base64_decode($m[2], true);
            if ($binary === false || $binary === '') {
                $out[] = $img;
                continue;
            }

            $ext = self::EXT[strtolower($m[1])] ?? 'jpg';
            $name = Str::uuid()->toString().'.'.$ext;

            Storage::disk(self::DISK)->put(self::DIR."/{$requestId}/{$name}", $binary);
            $out[] = self::PREFIX."{$requestId}/{$name}";
        }

        return $out;
    }

    /**
     * نشانگرهای ذخیره‌شده → آدرس قابل نمایش.
     *
     * ردیف‌های قدیمی که هنوز base64 دارند همان‌طور برمی‌گردند تا تا پیش از
     * اجرای `requests:move-images` هم چیزی از کار نیفتد.
     */
    public static function urls(?array $images): array
    {
        return collect($images ?? [])->map(function ($img) {
            if (! is_string($img) || ! str_starts_with($img, self::PREFIX)) {
                return $img;
            }

            [$requestId, $name] = array_pad(explode('/', substr($img, strlen(self::PREFIX)), 2), 2, null);
            if (! $requestId || ! $name) {
                return null;
            }

            return URL::temporarySignedRoute('request.image', now()->addDays(self::TTL_DAYS), [
                'request' => $requestId,
                'name' => $name,
            ]);
        })->filter()->values()->all();
    }

    /** فقط تصویرهای سبک (روی دیسک) — برای لیست‌ها، بدون base64 ردیف‌های قدیمی */
    public static function lightUrls(?array $images): array
    {
        $onDisk = collect($images ?? [])
            ->filter(fn ($i) => is_string($i) && str_starts_with($i, self::PREFIX))
            ->values()->all();

        return self::urls($onDisk);
    }

    /** مسیر مطلق فایل روی دیسک، یا null اگر نبود */
    public static function diskPath(int $requestId, string $name): ?string
    {
        // نام فایل از URL می‌آید: هیچ مسیری نباید از پوشه‌ی خودش بیرون بزند
        if ($name === '' || str_contains($name, '/') || str_contains($name, '\\') || str_contains($name, '..')) {
            return null;
        }

        $path = self::DIR."/{$requestId}/{$name}";

        return Storage::disk(self::DISK)->exists($path)
            ? Storage::disk(self::DISK)->path($path)
            : null;
    }

    public static function mimeOf(string $name): string
    {
        $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));

        return self::MIME[$ext] ?? 'application/octet-stream';
    }

    /** همه‌ی فایل‌های یک درخواست (هنگام حذف درخواست) */
    public static function forget(int $requestId): void
    {
        Storage::disk(self::DISK)->deleteDirectory(self::DIR."/{$requestId}");
    }
}
