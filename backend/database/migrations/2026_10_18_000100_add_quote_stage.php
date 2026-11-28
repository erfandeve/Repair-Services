<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * حذف قیمت‌گذاری خودکار و افزودن مرحله‌ی «اعلام قیمت توسط استادکار».
 *
 * پیش از این، هنگام پذیرش درخواست، قیمت از روی بودجه‌ی مشتری ست می‌شد و
 * مشتری بلافاصله باید پرداخت می‌کرد. حالا قیمت را فقط استادکار وارد می‌کند
 * (یا همان ابتدا، یا پس از بازدید حضوری) و تا تایید مشتری پرداختی انجام
 * نمی‌شود.
 *
 * چرخه‌ی جدید:
 *   pending → accepted → quoted → paid → in_progress → completed
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('service_requests', function (Blueprint $t) {
            // جزئیات قیمت اعلام‌شده: مبلغ، دستمزد، قطعات، توضیح و زمان‌ها
            $t->json('quote')->nullable()->after('final_price');
        });

        // افزودن وضعیت quoted به enum
        DB::statement("ALTER TABLE service_requests MODIFY COLUMN status
            ENUM('pending','accepted','quoted','paid','in_progress','completed','cancelled')
            NOT NULL DEFAULT 'pending'");

        /*
         * درخواست‌هایی که الان accepted هستند، قیمتشان از بودجه آمده بود.
         * آن‌ها را به quoted با همان قیمت منتقل می‌کنیم و «تاییدشده» علامت
         * می‌زنیم تا جریان فعلی‌شان قطع نشود.
         */
        $now = now()->toIso8601String();
        DB::table('service_requests')
            ->where('status', 'accepted')
            ->whereNotNull('final_price')
            ->update([
                'status' => 'quoted',
                'quote' => DB::raw("JSON_OBJECT('amount', final_price, 'note', 'منتقل‌شده از نسخه‌ی قبلی', 'submitted_at', '{$now}', 'approved_at', '{$now}')"),
            ]);
    }

    public function down(): void
    {
        DB::table('service_requests')->where('status', 'quoted')->update(['status' => 'accepted']);
        DB::statement("ALTER TABLE service_requests MODIFY COLUMN status
            ENUM('pending','accepted','paid','in_progress','completed','cancelled')
            NOT NULL DEFAULT 'pending'");
        Schema::table('service_requests', function (Blueprint $t) {
            $t->dropColumn('quote');
        });
    }
};
