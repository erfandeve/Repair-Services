<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * مدارک هویتی متخصص.
 *
 * علاوه بر مدرک فنی، حالا کارت ملی، شناسنامه، قبض محل سکونت و گواهی عدم
 * سوء پیشینه هم گرفته می‌شود. تاریخ صدور گواهی جدا ذخیره می‌شود چون از روی
 * تصویر نمی‌شود فهمید؛ قاعده این است که نباید بیش از دو هفته گذشته باشد.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('technicians', function (Blueprint $t) {
            $t->string('national_code', 10)->nullable()->after('user_id');
            $t->date('clearance_issued_at')->nullable()->after('documents');
        });
    }

    public function down(): void
    {
        Schema::table('technicians', function (Blueprint $t) {
            $t->dropColumn(['national_code', 'clearance_issued_at']);
        });
    }
};
