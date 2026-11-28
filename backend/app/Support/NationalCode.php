<?php

namespace App\Support;

/**
 * اعتبارسنجی کد ملی ایران.
 *
 * ده رقم است و رقم آخر، رقم کنترلی محاسبه‌شده از نه رقم اول. کدهایی که همه‌ی
 * ارقامشان یکسان است (۰۰۰۰۰۰۰۰۰۰، ۱۱۱۱۱۱۱۱۱۱ …) از نظر فرمول درست درمی‌آیند
 * ولی واقعی نیستند، پس جدا رد می‌شوند.
 */
class NationalCode
{
    public static function isValid(?string $code): bool
    {
        $code = Digits::toEnglish((string) $code);

        if (! preg_match('/^\d{10}$/', $code)) {
            return false;
        }

        if (preg_match('/^(\d)\1{9}$/', $code)) {
            return false;
        }

        $sum = 0;
        for ($i = 0; $i < 9; $i++) {
            $sum += ((int) $code[$i]) * (10 - $i);
        }

        $remainder = $sum % 11;
        $check = (int) $code[9];

        return $remainder < 2 ? $check === $remainder : $check === 11 - $remainder;
    }
}
