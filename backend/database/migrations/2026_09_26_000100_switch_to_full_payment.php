<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * حذف بیعانه: مشتری پس از پذیرش متخصص، «کل هزینه» را یکجا پرداخت می‌کند.
 *   deposit_paid → paid        |  settled → completed
 *   payment types: deposit/settlement → payment ، به‌علاوه‌ی نوع جدید extra
 * ستون paid_amount مجموع پرداختی مشتری را نگه می‌دارد (برای هزینه‌های اضافه).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('service_requests', function (Blueprint $t) {
            $t->unsignedBigInteger('paid_amount')->default(0)->after('final_price');
        });

        // enum را موقتاً باز می‌کنیم تا بتوانیم مقادیر قدیمی را نگاشت کنیم
        DB::statement("ALTER TABLE service_requests MODIFY status VARCHAR(20) NOT NULL DEFAULT 'pending'");
        DB::statement("UPDATE service_requests SET status = 'paid' WHERE status = 'deposit_paid'");
        DB::statement("UPDATE service_requests SET status = 'completed' WHERE status = 'settled'");
        DB::statement("ALTER TABLE service_requests MODIFY status ENUM('pending','accepted','paid','in_progress','completed','cancelled') NOT NULL DEFAULT 'pending'");

        DB::statement("ALTER TABLE payments MODIFY type VARCHAR(20) NOT NULL DEFAULT 'payment'");
        DB::statement("UPDATE payments SET type = 'payment' WHERE type IN ('deposit','settlement')");
        DB::statement("ALTER TABLE payments MODIFY type ENUM('payment','extra','commission') NOT NULL DEFAULT 'payment'");

        // مبلغ پرداخت‌شده‌ی هر درخواست از تراکنش‌های موفقش بازسازی می‌شود
        DB::statement("
            UPDATE service_requests r
            SET paid_amount = COALESCE((
                SELECT SUM(p.amount) FROM payments p
                WHERE p.request_id = r.id AND p.status = 'success' AND p.type <> 'commission'
            ), 0)
        ");

        // ستون بیعانه دیگر استفاده نمی‌شود
        Schema::table('service_requests', fn (Blueprint $t) => $t->dropColumn('deposit'));
    }

    public function down(): void
    {
        Schema::table('service_requests', function (Blueprint $t) {
            $t->dropColumn('paid_amount');
            $t->json('deposit')->nullable();
        });
        DB::statement("ALTER TABLE service_requests MODIFY status ENUM('pending','accepted','deposit_paid','in_progress','completed','settled','cancelled') NOT NULL DEFAULT 'pending'");
        DB::statement("ALTER TABLE payments MODIFY type ENUM('deposit','settlement','commission') NOT NULL DEFAULT 'settlement'");
    }
};
