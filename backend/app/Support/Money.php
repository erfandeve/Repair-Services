<?php

namespace App\Support;

/** محاسبات مالی پلتفرم. */
class Money
{
    public const PLATFORM_COMMISSION = 0.10;

    /** سهم پلتفرم از مبلغ کار */
    public static function platformShare($final): int
    {
        return (int) round(((int) $final) * self::PLATFORM_COMMISSION);
    }

    /** سهم خالص متخصص = مبلغ کل منهای کمیسیون */
    public static function technicianShare($final): int
    {
        return (int) round(((int) $final) - self::platformShare($final));
    }

    /**
     * بدهی کمیسیون در پرداخت نقدی: چون کل پول مستقیم به متخصص رسیده و چیزی
     * نزد پلتفرم نیست، تمام کمیسیون بدهیِ اوست.
     */
    public static function cashDebt($final): int
    {
        return self::platformShare($final);
    }
}
