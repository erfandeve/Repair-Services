<?php

namespace App\Support;

use App\Events\LiveUpdate;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/**
 * ارسال ریل‌تایم به کانال‌های مرتبط.
 *
 * - پس از commit تراکنش اجرا می‌شود تا کلاینت هرگز داده‌ی نیمه‌کاره نخواند.
 * - اگر سرور WebSocket (Reverb) در دسترس نباشد، فقط لاگ می‌شود؛ درخواست اصلیِ
 *   API هرگز به‌خاطر ریل‌تایم شکست نمی‌خورد.
 */
class Live
{
    /**
     * @param  int[]  $userIds  کاربرانی که باید مطلع شوند
     */
    public static function send(
        array $userIds,
        string $topic,
        ?int $entityId = null,
        bool $admins = false,
        bool $technicians = false,
        ?array $notification = null,
    ): void {
        $channels = collect($userIds)->filter()->unique()->map(fn ($id) => "user.$id")->values()->all();
        if ($admins) {
            $channels[] = 'admins';
        }
        if ($technicians) {
            $channels[] = 'technicians';
        }
        if (! $channels) {
            return;
        }

        DB::afterCommit(function () use ($channels, $topic, $notification, $entityId) {
            try {
                broadcast(new LiveUpdate($channels, $topic, $notification, $entityId));
            } catch (\Throwable $e) {
                Log::warning('Realtime broadcast failed: '.$e->getMessage());
            }
        });
    }
}
