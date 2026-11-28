<?php

namespace App\Support;

use App\Models\Notification;

/**
 * نقطه‌ی واحدِ همه‌ی اعلان‌های سیستم. هر رویداد (پذیرش، پرداخت، بازدید،
 * هزینه‌ی اضافه، تخلف، تایید مدارک و…) از همین‌جا عبور می‌کند و سه کار انجام می‌شود:
 *   ۱) ذخیره در دیتابیس  → زنگوله‌ی داخل پنل
 *   ۲) ارسال ریل‌تایم    → بدون رفرش، اعلان و داده‌ی صفحه همان لحظه به‌روز می‌شود
 *   ۳) Web Push           → نوتیف روی گوشی/دسکتاپ حتی وقتی سایت بسته است
 */
class Notify
{
    public static function push(int $userId, string $type, string $title, ?string $body = null, ?string $link = null): void
    {
        $n = Notification::create([
            'user_id' => $userId,
            'type' => $type,
            'title' => $title,
            'body' => $body,
            'link' => $link,
            'read' => false,
        ]);

        Live::send([$userId], 'notifications', $n->id, notification: [
            'id' => $n->id,
            'type' => $type,
            'title' => $title,
            'body' => $body,
            'link' => $link,
        ]);

        Push::toUser($userId, $title, $body, $link, $type);
    }
}
