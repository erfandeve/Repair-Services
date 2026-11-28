<?php

namespace App\Support;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * درگاه پرداخت زیبال.
 *
 * نکته‌ی مهم: زیبال مبلغ را به **ریال** می‌گیرد، ولی کل سامانه با **تومان**
 * کار می‌کند. تبدیل فقط در همین کلاس انجام می‌شود تا جای دیگری اشتباه نشود.
 *
 * زیبال روی مرچنت، محدودیت IP دارد: IP خروجی سرور باید در پنل زیبال مجاز
 * شده باشد وگرنه result=115 برمی‌گردد.
 */
class Zibal
{
    private const BASE = 'https://gateway.zibal.ir';

    /** پیام‌های خطای زیبال به فارسی */
    private const ERRORS = [
        102 => 'merchant یافت نشد یا غیرفعال است.',
        103 => 'merchant غیرفعال است.',
        104 => 'merchant نامعتبر است.',
        105 => 'مبلغ باید بیشتر از ۱٬۰۰۰ ریال باشد.',
        106 => 'آدرس بازگشت نامعتبر است.',
        113 => 'مبلغ تراکنش از سقف مجاز بیشتر است.',
        114 => 'شماره موبایل نامعتبر است.',
        115 => 'IP سرور در پنل زیبال مجاز نشده است.',
        201 => 'این تراکنش قبلاً تایید شده است.',
        202 => 'سفارش پرداخت نشده یا ناموفق بوده است.',
        203 => 'trackId نامعتبر است.',
    ];

    public static function enabled(): bool
    {
        return (bool) config('services.zibal.merchant');
    }

    private static function merchant(): string
    {
        return (string) config('services.zibal.merchant');
    }

    /** تومان → ریال */
    public static function toRial(int $toman): int
    {
        return $toman * 10;
    }

    /** ریال → تومان */
    public static function toToman(int $rial): int
    {
        return intdiv($rial, 10);
    }

    /**
     * ساخت تراکنش. خروجی: ['ok'=>bool, 'trackId'=>?int, 'url'=>?string, 'error'=>?string]
     */
    public static function request(int $amountToman, string $callbackUrl, string $orderId, ?string $mobile = null, ?string $description = null): array
    {
        $payload = array_filter([
            'merchant' => self::merchant(),
            'amount' => self::toRial($amountToman),
            'callbackUrl' => $callbackUrl,
            'orderId' => $orderId,
            'mobile' => $mobile,
            'description' => $description,
        ], fn ($v) => $v !== null && $v !== '');

        try {
            $res = Http::timeout(20)->acceptJson()->post(self::BASE.'/v1/request', $payload)->json();
        } catch (\Throwable $e) {
            Log::error('zibal.request.failed', ['msg' => $e->getMessage()]);
            return ['ok' => false, 'error' => 'ارتباط با درگاه پرداخت برقرار نشد. کمی بعد دوباره تلاش کنید.'];
        }

        $code = (int) ($res['result'] ?? 0);
        if ($code !== 100) {
            Log::warning('zibal.request.rejected', ['result' => $code, 'message' => $res['message'] ?? null]);
            return ['ok' => false, 'error' => self::ERRORS[$code] ?? ('خطای درگاه پرداخت ('.$code.')')];
        }

        $trackId = (int) $res['trackId'];
        return ['ok' => true, 'trackId' => $trackId, 'url' => self::BASE.'/start/'.$trackId];
    }

    /**
     * تایید تراکنش پس از بازگشت از درگاه.
     * خروجی: ['ok'=>bool, 'amountToman'=>?int, 'refNumber'=>?string, 'cardMask'=>?string, 'error'=>?string, 'alreadyVerified'=>bool]
     */
    public static function verify(int $trackId): array
    {
        try {
            $res = Http::timeout(20)->acceptJson()
                ->post(self::BASE.'/v1/verify', ['merchant' => self::merchant(), 'trackId' => $trackId])
                ->json();
        } catch (\Throwable $e) {
            Log::error('zibal.verify.failed', ['trackId' => $trackId, 'msg' => $e->getMessage()]);
            return ['ok' => false, 'error' => 'ارتباط با درگاه برای تایید تراکنش برقرار نشد.', 'alreadyVerified' => false];
        }

        $code = (int) ($res['result'] ?? 0);

        // ۲۰۱ یعنی قبلاً verify شده — تراکنش معتبر است ولی نباید دوباره حساب شود
        if ($code === 201) {
            return ['ok' => false, 'alreadyVerified' => true, 'error' => self::ERRORS[201]];
        }

        if ($code !== 100) {
            Log::warning('zibal.verify.rejected', ['trackId' => $trackId, 'result' => $code]);
            return ['ok' => false, 'alreadyVerified' => false, 'error' => self::ERRORS[$code] ?? ('تراکنش تایید نشد ('.$code.')')];
        }

        return [
            'ok' => true,
            'alreadyVerified' => false,
            'amountToman' => self::toToman((int) ($res['amount'] ?? 0)),
            'refNumber' => isset($res['refNumber']) ? (string) $res['refNumber'] : null,
            'cardMask' => $res['cardNumber'] ?? null,
        ];
    }
}
