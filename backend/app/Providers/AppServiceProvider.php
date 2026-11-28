<?php

namespace App\Providers;

use App\Models\Payment;
use App\Models\Review;
use App\Models\ServiceRequest;
use App\Models\Technician;
use App\Models\Ticket;
use App\Models\TicketMessage;
use App\Models\User;
use App\Models\Violation;
use App\Support\Live;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    /**
     * ناظرهای ریل‌تایم: هر تغییر داده‌ای، همه‌ی افراد مرتبط را همان لحظه باخبر
     * می‌کند تا صفحه‌شان بدون رفرش به‌روز شود.
     */
    public function boot(): void
    {
        ServiceRequest::saved(function (ServiceRequest $r) {
            $users = [$r->customer_id];
            if ($r->technician_id) {
                $users[] = Technician::whereKey($r->technician_id)->value('user_id');
            }
            $oldTech = $r->getOriginal('technician_id');
            if ($oldTech && $oldTech !== $r->technician_id) {
                $users[] = Technician::whereKey($oldTech)->value('user_id');
            }

            // درخواستی که وارد صفِ «در دسترس» شد یا از آن خارج شد (مثلاً کسی
            // پذیرفت) ⇒ لیست همه‌ی متخصصان باید فوراً به‌روز شود.
            $wasPending = $r->getOriginal('status') === 'pending';
            $isPending = $r->status === 'pending';
            $affectsQueue = $r->wasRecentlyCreated || $wasPending || $isPending;

            Live::send($users, 'requests', $r->id, admins: true, technicians: $affectsQueue);
        });

        Payment::saved(fn (Payment $p) => Live::send(
            [$p->user_id, $p->request?->customer_id], 'payments', $p->id, admins: true,
        ));

        Technician::saved(fn (Technician $t) => Live::send([$t->user_id], 'technician', $t->id, admins: true));

        User::saved(fn (User $u) => Live::send([$u->id], 'users', $u->id, admins: true));

        Ticket::saved(fn (Ticket $t) => Live::send([$t->user_id], 'tickets', $t->id, admins: true));

        TicketMessage::created(function (TicketMessage $m) {
            $owner = Ticket::whereKey($m->ticket_id)->value('user_id');
            Live::send([$owner], 'tickets', $m->ticket_id, admins: true);
        });

        Violation::saved(fn (Violation $v) => Live::send([$v->customer_id], 'violations', $v->id, admins: true));

        Review::created(function (Review $r) {
            $techUser = Technician::whereKey($r->technician_id)->value('user_id');
            Live::send([$r->customer_id, $techUser], 'reviews', $r->id, admins: true);
        });
    }
}
