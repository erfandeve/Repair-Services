<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** فیلدهای لازم برای درگاه زیبال */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $t) {
            // شناسه‌ی تراکنش زیبال — برای verify و جلوگیری از پردازش دوباره
            $t->unsignedBigInteger('track_id')->nullable()->unique()->after('gateway');
            $t->string('ref_number')->nullable()->after('track_id');
            $t->text('gateway_message')->nullable()->after('ref_number');
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $t) {
            $t->dropColumn(['track_id', 'ref_number', 'gateway_message']);
        });
    }
};
