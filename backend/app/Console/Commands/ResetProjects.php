<?php

namespace App\Console\Commands;

use App\Models\Payment;
use App\Models\ServiceRequest;
use App\Models\Technician;
use App\Models\Ticket;
use App\Models\TicketMessage;
use App\Models\Violation;
use App\Models\Withdrawal;
use App\Support\RequestImages;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * صفر کردن پروژه‌ها و حساب‌های مالی — بدون دست‌زدن به کاربران و استادکارها.
 *
 * پاک می‌شود: درخواست‌ها، پرداخت‌ها، تخلف‌ها، درخواست‌های برداشت، تیکت‌ها و
 * تصویرهای درخواست‌ها روی دیسک. کمیسیون و موجودی هر استادکار صفر می‌شود.
 *
 * دست نمی‌خورد: کاربران، پروفایل و مدارک و وضعیت تاییدِ استادکارها،
 * دسته‌بندی‌ها، محصولات، تنظیمات و اعلان‌ها.
 *
 * نکته: ردیف `reviews` کلید خارجیِ CASCADE روی درخواست دارد، پس با پاک‌شدن
 * درخواست‌ها خودبه‌خود می‌رود؛ به همین دلیل rating و reviews_count هم صفر
 * می‌شوند تا امتیاز بی‌پشتوانه روی سایت نماند. jobs_done دست‌نخورده می‌ماند.
 */
class ResetProjects extends Command
{
    protected $signature = 'ostap:reset-projects {--force : بدون پرسیدن}';

    protected $description = 'پاک‌کردن همه‌ی پروژه‌ها و صفر کردن کمیسیون/موجودی استادکارها';

    public function handle(): int
    {
        $counts = [
            'درخواست‌ها' => ServiceRequest::count(),
            'پرداخت‌ها' => Payment::count(),
            'تخلف‌ها' => Violation::count(),
            'درخواست‌های برداشت' => Withdrawal::count(),
            'تیکت‌ها' => Ticket::count(),
        ];

        foreach ($counts as $label => $n) {
            $this->line("  {$label}: {$n}");
        }

        if (! $this->option('force') && ! $this->confirm('همه‌ی این‌ها پاک شوند؟ برگشت‌پذیر نیست.')) {
            $this->warn('لغو شد.');

            return self::FAILURE;
        }

        // فایل‌های روی دیسک قبل از پاک‌شدن ردیف‌ها، وگرنه شناسه‌ها را گم می‌کنیم
        ServiceRequest::select('id')->pluck('id')->each(fn ($id) => RequestImages::forget((int) $id));

        DB::transaction(function () {
            TicketMessage::query()->delete();
            Ticket::query()->delete();
            Withdrawal::query()->delete();
            Violation::query()->delete();
            Payment::query()->delete();
            ServiceRequest::query()->delete(); // reviews با CASCADE می‌رود

            Technician::query()->update([
                'commission_due' => 0,
                'balance' => 0,
                'rating' => 0,
                'reviews_count' => 0,
            ]);
        });

        $this->info('پاک شد. کمیسیون و موجودی همه‌ی استادکارها صفر است.');

        return self::SUCCESS;
    }
}
