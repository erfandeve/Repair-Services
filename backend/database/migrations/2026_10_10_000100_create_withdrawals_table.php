<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * درخواست تسویه‌ی استادکار به حساب بانکی.
 *
 * وقتی درخواست ثبت می‌شود مبلغ فوراً از balance کم و اینجا «رزرو» می‌شود،
 * تا استادکار نتواند یک موجودی را دو بار درخواست کند. اگر ادمین رد کند،
 * مبلغ به balance برمی‌گردد.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('withdrawals', function (Blueprint $t) {
            $t->id();
            $t->foreignId('technician_id')->constrained()->cascadeOnDelete();
            $t->unsignedBigInteger('amount');
            $t->string('iban', 26);            // شبا بدون IR
            $t->string('holder_name');
            $t->enum('status', ['pending', 'paid', 'rejected'])->default('pending');
            $t->string('reference')->nullable();   // شماره پیگیری واریز
            $t->text('admin_note')->nullable();
            $t->timestamp('processed_at')->nullable();
            $t->timestamps();

            $t->index(['technician_id', 'status']);
        });

        // شبای پیش‌فرض استادکار تا هر بار دوباره وارد نکند
        Schema::table('technicians', function (Blueprint $t) {
            $t->string('iban', 26)->nullable()->after('commission_due');
            $t->string('bank_holder_name')->nullable()->after('iban');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('withdrawals');
        Schema::table('technicians', function (Blueprint $t) {
            $t->dropColumn(['iban', 'bank_holder_name']);
        });
    }
};
