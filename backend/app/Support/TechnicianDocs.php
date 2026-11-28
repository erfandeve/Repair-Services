<?php

namespace App\Support;

use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;

/**
 * مدارک متخصص — روی دیسک، نه داخل دیتابیس.
 *
 * هر متخصص پنج مدرک می‌دهد و هر کدام می‌تواند چند مگابایت باشد. اگر مثل قبل
 * base64 داخل ستون JSON بماند، ردیف‌های جدول متخصص‌ها همان بلایی را سر
 * کوئری‌ها می‌آورند که تصویر درخواست‌ها آورد (خطای Out of sort memory).
 * پس همان الگوی [[RequestImages]] اینجا هم اجرا می‌شود: فایل روی دیسک،
 * نشانگر کوتاه در ستون، و در پاسخ API یک URL امضاشده‌ی موقت.
 */
class TechnicianDocs
{
    private const DISK = 'local';
    private const DIR = 'technician-docs';
    private const PREFIX = 'file:';
    private const TTL_DAYS = 3;

    /** مدارک لازم — ترتیب همین است که به متخصص و ادمین نشان داده می‌شود */
    public const TYPES = [
        'national_card' => 'تصویر کارت ملی',
        'birth_certificate' => 'تصویر شناسنامه',
        'skill_certificate' => 'مدرک فنی (کارت مهارت / پروانه اشتغال)',
        'utility_bill' => 'قبض آب، برق یا تلفن محل سکونت',
        'clearance' => 'گواهی عدم سوء پیشینه',
    ];

    private const EXT = [
        'image/jpeg' => 'jpg', 'image/jpg' => 'jpg', 'image/png' => 'png',
        'image/webp' => 'webp', 'image/gif' => 'gif', 'image/heic' => 'heic',
        'application/pdf' => 'pdf',
    ];

    private const MIME = [
        'jpg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp',
        'gif' => 'image/gif', 'heic' => 'image/heic', 'pdf' => 'application/pdf',
    ];

    /**
     * مدارک ورودی (data-URL ـه base64) را روی دیسک می‌نویسد.
     *
     * ورودی: [['type' => 'national_card', 'name' => '…', 'file' => 'data:…'], …]
     * خروجی: همان ساختار، ولی `file` یک نشانگر کوتاه است.
     *
     * مدارک قبلی‌ای که دوباره فرستاده نشده‌اند دست‌نخورده می‌مانند، تا متخصص
     * بتواند فقط یکی از مدارکش را اصلاح کند.
     */
    public static function store(int $technicianId, array $incoming, array $existing = []): array
    {
        $kept = [];
        foreach ($existing as $doc) {
            if (is_array($doc) && ! empty($doc['type'])) {
                $kept[$doc['type']] = $doc;
            }
        }

        foreach ($incoming as $doc) {
            if (! is_array($doc) || empty($doc['type']) || ! isset(self::TYPES[$doc['type']])) {
                continue;
            }

            $raw = (string) ($doc['file'] ?? '');

            // اگر همان نشانگر قبلی برگشته، یعنی مدرک عوض نشده است
            if (str_starts_with($raw, self::PREFIX)) {
                $kept[$doc['type']] = $doc;
                continue;
            }

            if (! preg_match('#^data:([a-zA-Z0-9.+/-]+)(?:;[^,;]*)*;base64,(.+)$#s', $raw, $m)) {
                continue;
            }

            $binary = base64_decode($m[2], true);
            if ($binary === false || $binary === '') {
                continue;
            }

            $ext = self::EXT[strtolower($m[1])] ?? 'jpg';
            $name = Str::uuid()->toString().'.'.$ext;
            Storage::disk(self::DISK)->put(self::DIR."/{$technicianId}/{$name}", $binary);

            $kept[$doc['type']] = [
                'type' => $doc['type'],
                'name' => self::TYPES[$doc['type']],
                'file' => self::PREFIX."{$technicianId}/{$name}",
                'uploaded_at' => now()->toIso8601String(),
            ];
        }

        // خروجی به همان ترتیبِ ثابتِ TYPES
        $out = [];
        foreach (array_keys(self::TYPES) as $type) {
            if (isset($kept[$type])) {
                $out[] = $kept[$type];
            }
        }

        return $out;
    }

    /** نشانگرها → لینک امضاشده‌ی قابل نمایش */
    public static function urls(?array $docs): array
    {
        return collect($docs ?? [])->map(function ($doc) {
            if (! is_array($doc)) {
                return null;
            }

            $file = (string) ($doc['file'] ?? '');
            if (str_starts_with($file, self::PREFIX)) {
                [$techId, $name] = array_pad(explode('/', substr($file, strlen(self::PREFIX)), 2), 2, null);
                if ($techId && $name) {
                    $doc['file'] = URL::temporarySignedRoute('technician.doc', now()->addDays(self::TTL_DAYS), [
                        'technician' => $techId,
                        'name' => $name,
                    ]);
                }
            }

            $doc['label'] = self::TYPES[$doc['type'] ?? ''] ?? ($doc['name'] ?? 'مدرک');

            return $doc;
        })->filter()->values()->all();
    }

    /** کدام مدارکِ لازم هنوز داده نشده‌اند؟ */
    public static function missing(?array $docs): array
    {
        $have = collect($docs ?? [])->pluck('type')->filter()->all();

        return collect(self::TYPES)
            ->reject(fn ($label, $type) => in_array($type, $have, true))
            ->values()->all();
    }

    public static function diskPath(int $technicianId, string $name): ?string
    {
        if ($name === '' || str_contains($name, '/') || str_contains($name, '\\') || str_contains($name, '..')) {
            return null;
        }

        $path = self::DIR."/{$technicianId}/{$name}";

        return Storage::disk(self::DISK)->exists($path)
            ? Storage::disk(self::DISK)->path($path)
            : null;
    }

    public static function mimeOf(string $name): string
    {
        return self::MIME[strtolower(pathinfo($name, PATHINFO_EXTENSION))] ?? 'application/octet-stream';
    }
}
