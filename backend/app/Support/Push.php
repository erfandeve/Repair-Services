<?php

namespace App\Support;

use App\Models\PushSubscription;
use Illuminate\Support\Facades\Log;
use Minishlink\WebPush\Subscription;
use Minishlink\WebPush\WebPush;

use function Illuminate\Support\defer;

/**
 * نوتیف Web Push به همه‌ی دستگاه‌های یک کاربر — حتی وقتی سایت/برنامه بسته است.
 *
 * ارسال با defer() بعد از برگشتِ پاسخ HTTP انجام می‌شود تا کاربر منتظر
 * سرویس‌های پوش (گوگل/اپل/موزیلا) نماند.
 */
class Push
{
    public static function toUser(int $userId, string $title, ?string $body = null, ?string $link = null, ?string $tag = null): void
    {
        $config = config('services.webpush');
        if (empty($config['public_key']) || empty($config['private_key'])) {
            return;
        }

        defer(function () use ($userId, $title, $body, $link, $tag, $config) {
            $subs = PushSubscription::where('user_id', $userId)->get();
            if ($subs->isEmpty()) {
                return;
            }

            try {
                $webPush = new WebPush([
                    'VAPID' => [
                        'subject' => $config['subject'],
                        'publicKey' => $config['public_key'],
                        'privateKey' => $config['private_key'],
                    ],
                ], ['TTL' => 86400, 'urgency' => 'high']);

                $payload = json_encode([
                    'title' => $title,
                    'body' => $body,
                    'url' => $link ?: '/',
                    'tag' => $tag,
                ], JSON_UNESCAPED_UNICODE);

                foreach ($subs as $s) {
                    $webPush->queueNotification(Subscription::create([
                        'endpoint' => $s->endpoint,
                        'keys' => ['p256dh' => $s->p256dh, 'auth' => $s->auth],
                        // استاندارد RFC 8291؛ سرویس پوش اپل (آیفون) فقط همین را می‌پذیرد
                        // و همه‌ی مرورگرهای مدرن (Chrome/Firefox/Edge/Samsung) پشتیبانی می‌کنند
                        'contentEncoding' => 'aes128gcm',
                    ]), $payload);
                }

                foreach ($webPush->flush() as $report) {
                    // دستگاهی که اشتراکش منقضی/لغو شده (404/410) حذف می‌شود
                    if ($report->isSubscriptionExpired()) {
                        PushSubscription::where('endpoint', $report->getEndpoint())->delete();
                    } elseif (! $report->isSuccess()) {
                        Log::warning('Web push failed: '.$report->getReason());
                    }
                }
            } catch (\Throwable $e) {
                Log::warning('Web push error: '.$e->getMessage());
            }
        });
    }
}
