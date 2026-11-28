<?php

namespace App\Console\Commands;

use App\Models\ServiceRequest;
use App\Support\RequestImages;
use Illuminate\Console\Command;

/**
 * انتقال تصویرهای base64 از ستون JSON به دیسک.
 *
 * یک‌بار بعد از استقرار اجرا می‌شود. ردیف‌هایی که قبلاً منتقل شده‌اند
 * دست‌نخورده می‌مانند، پس اجرای دوباره بی‌خطر است.
 */
class MoveRequestImages extends Command
{
    protected $signature = 'requests:move-images {--dry-run : فقط گزارش بده، چیزی را تغییر نده}';

    protected $description = 'انتقال تصویرهای base64 درخواست‌ها از دیتابیس به دیسک';

    public function handle(): int
    {
        $dry = (bool) $this->option('dry-run');
        $moved = 0;
        $freed = 0;

        ServiceRequest::select('id', 'images')->orderBy('id')->chunkById(20, function ($rows) use (&$moved, &$freed, $dry) {
            foreach ($rows as $r) {
                $images = $r->images ?? [];
                $legacy = collect($images)->filter(fn ($i) => is_string($i) && str_starts_with($i, 'data:'));

                if ($legacy->isEmpty()) {
                    continue;
                }

                $bytes = $legacy->sum(fn ($i) => strlen($i));
                $this->line(sprintf('#%d — %d تصویر، %s', $r->id, $legacy->count(), $this->human($bytes)));

                if (! $dry) {
                    $r->images = RequestImages::store($r->id, $images);
                    $r->save();
                }

                $moved++;
                $freed += $bytes;
            }
        });

        $this->info(sprintf(
            '%s %d درخواست — %s از دیتابیس آزاد شد.',
            $dry ? 'قابل انتقال:' : 'منتقل شد:',
            $moved,
            $this->human($freed),
        ));

        return self::SUCCESS;
    }

    private function human(int $bytes): string
    {
        return $bytes >= 1048576
            ? round($bytes / 1048576, 1).' MB'
            : round($bytes / 1024).' KB';
    }
}
