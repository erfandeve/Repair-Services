<?php

namespace App\Support;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * ارسال پیامک از طریق وب‌سرویس پیامک‌پنل (پیامیتو).
 *
 * برای کد یک‌بارمصرف از «خط اشتراکی با پترن» استفاده می‌شود:
 * BaseServiceNumber با bodyId همان کد پترن. متغیرهای پترن با `;` جدا می‌شوند.
 *
 * نکته: فیلد password در این وب‌سرویس معمولاً **کلید وب‌سرویس** است، نه رمز
 * ورود به پنل. اگر RetStatus=0 برگردد یعنی همین مورد.
 */
class Sms
{
    private const BASE = 'https://rest.payamak-panel.com/api/SendSMS';

    /** پیام خطاهای وب‌سرویس به فارسی */
    private const ERRORS = [
        0 => 'نام کاربری یا کلید وب‌سرویس پیامک اشتباه است.',
        2 => 'اعتبار پنل پیامک کافی نیست.',
        3 => 'سقف ارسال روزانه پر شده است.',
        5 => 'شماره فرستنده معتبر نیست.',
        6 => 'ارسال از این خط مجاز نیست یا سامانه در حال به‌روزرسانی است.',
        7 => 'متن پیام حاوی کلمه‌ی فیلترشده است.',
        10 => 'حساب پنل پیامک فعال نیست.',
        11 => 'ارسال پیامک ناموفق بود.',
        16 => 'شماره گیرنده یافت نشد.',
        18 => 'شماره موبایل معتبر نیست.',
        19 => 'سقف ارسال روزانه‌ی وب‌سرویس پر شده است.',
        35 => 'اطلاعات ارسال نامعتبر است (شماره یا پترن).',
        -100 => 'خطای داخلی سامانه‌ی پیامک.',
        -108 => 'IP سرور به‌دلیل تلاش‌های ناموفق مسدود شده است.',
        -109 => 'باید IP مجاز در پنل پیامک تنظیم شود.',
        -110 => 'باید به‌جای رمز عبور، کلید وب‌سرویس استفاده شود.',
        -111 => 'IP سرور در پنل پیامک مجاز نیست.',
        -112 => 'دسترسی وب‌سرویس برای این حساب غیرفعال است.',
    ];

    public static function enabled(): bool
    {
        return (bool) (config('services.sms.username') && config('services.sms.password'));
    }

    private static function creds(): array
    {
        return [
            'username' => (string) config('services.sms.username'),
            'password' => (string) config('services.sms.password'),
        ];
    }

    /**
     * ارسال کد یک‌بارمصرف با پترن.
     * خروجی: ['ok' => bool, 'error' => ?string, 'ref' => ?string]
     */
    public static function sendOtp(string $phone, string $code): array
    {
        $bodyId = config('services.sms.pattern_id');
        if (! $bodyId) {
            return ['ok' => false, 'error' => 'کد پترن پیامک تنظیم نشده است.'];
        }

        return self::call('BaseServiceNumber', [
            ...self::creds(),
            'text' => $code,      // تنها متغیر پترن
            'to' => $phone,
            'bodyId' => (int) $bodyId,
        ]);
    }

    /** ارسال پیامک متنی ساده (برای اطلاع‌رسانی‌های غیر OTP) */
    public static function send(string $phone, string $text): array
    {
        $from = config('services.sms.from');
        if (! $from) {
            return ['ok' => false, 'error' => 'شماره فرستنده پیامک تنظیم نشده است.'];
        }

        return self::call('SendSMS', [
            ...self::creds(),
            'to' => $phone,
            'from' => (string) $from,
            'text' => $text,
            'isflash' => false,
        ]);
    }

    private static function call(string $endpoint, array $payload): array
    {
        try {
            $res = Http::timeout(20)
                ->withHeaders(['Content-Type' => 'application/json; charset=utf-8'])
                ->post(self::BASE.'/'.$endpoint, $payload)
                ->json();
        } catch (\Throwable $e) {
            Log::error('sms.failed', ['endpoint' => $endpoint, 'msg' => $e->getMessage()]);
            return ['ok' => false, 'error' => 'ارتباط با سامانه‌ی پیامک برقرار نشد.'];
        }

        $status = (int) ($res['RetStatus'] ?? -1);
        if ($status !== 1) {
            Log::warning('sms.rejected', [
                'endpoint' => $endpoint,
                'status' => $status,
                'str' => $res['StrRetStatus'] ?? null,
            ]);

            return ['ok' => false, 'error' => self::ERRORS[$status] ?? ('خطای سامانه‌ی پیامک ('.$status.')')];
        }

        return ['ok' => true, 'ref' => (string) ($res['Value'] ?? '')];
    }
}
