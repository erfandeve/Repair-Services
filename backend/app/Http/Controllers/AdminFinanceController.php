<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use App\Models\ServiceRequest;
use App\Models\Technician;
use App\Models\Withdrawal;
use App\Support\Money;
use Illuminate\Http\Request;

/**
 * گزارش مالی پنل مدیریت.
 *
 * دو سوالی که ادمین باید بتواند جواب بدهد:
 *   ۱) این عددِ «درآمد کل» و «کمیسیون» از کجا آمده؟ ← ریز پروژه‌ها
 *   ۲) این استادکار که درخواست برداشت زده، واقعاً این‌قدر طلب دارد؟
 *      ← دفترِ همان استادکار: کارها، تاریخ‌ها، کمیسیون، برداشت‌ها
 *
 * هیچ عددی اینجا ذخیره نمی‌شود؛ همه از روی داده‌ی واقعی حساب می‌شود تا با
 * چیزی که در صفحه‌های دیگر دیده می‌شود اختلاف پیدا نکند.
 */
class AdminFinanceController extends Controller
{
    /** کارهایی که پول‌شان قطعی شده و در محاسبه‌ی درآمد می‌آیند */
    private const EARNING_STATUSES = ['completed'];

    public function overview(Request $req)
    {
        $from = $req->date('from');
        $to = $req->date('to');

        $q = ServiceRequest::with(['customer', 'technician.user', 'category']);
        if ($from) {
            $q->where('created_at', '>=', $from->startOfDay());
        }
        if ($to) {
            $q->where('created_at', '<=', $to->endOfDay());
        }

        $requests = $q->orderByDesc('id')->get();
        $earning = $requests->whereIn('status', self::EARNING_STATUSES);

        $projects = $requests->map(fn ($r) => $this->projectRow($r))->values();

        $payments = Payment::with(['user', 'request'])->orderByDesc('id')->get()
            ->map(fn ($p) => [
                'id' => $p->id,
                'request_id' => $p->request_id,
                'request_title' => $p->request?->title,
                'user_name' => $p->user?->name,
                'type' => $p->type,
                'type_label' => $this->paymentLabel($p->type),
                'amount' => (int) $p->amount,
                'gateway' => $p->gateway,
                'status' => $p->status,
                'ref_code' => $p->ref_code,
                'ref_number' => $p->ref_number,
                'paid_at' => optional($p->paid_at)->toIso8601String(),
                'created_at' => optional($p->created_at)->toIso8601String(),
            ])->values();

        $successful = $payments->where('status', 'success');

        return response()->json([
            'totals' => [
                'revenue' => $revenue = $earning->sum(fn ($r) => (int) ($r->final_price ?? 0)),
                'commission' => $commission = $earning->sum(fn ($r) => Money::platformShare($r->final_price ?? 0)),
                'technician_share' => $revenue - $commission,
                'projects_counted' => $earning->count(),
                'projects_total' => $requests->count(),

                // پولی که واقعاً جابه‌جا شده
                'collected_online' => (int) $successful->whereIn('type', ['payment', 'extra'])->sum('amount'),
                'collected_commission' => (int) $successful->where('type', 'commission')->sum('amount'),
                'settled_cash' => $earning->filter(fn ($r) => ($r->settlement['method'] ?? null) === 'cash')
                    ->sum(fn ($r) => (int) ($r->final_price ?? 0)),

                // طلب و بدهی باقی‌مانده
                'commission_due' => (int) Technician::sum('commission_due'),
                'technician_balance' => (int) Technician::sum('balance'),
                'withdrawals_pending' => (int) Withdrawal::where('status', 'pending')->sum('amount'),
            ],
            'projects' => $projects,
            'payments' => $payments,
            'technicians' => $this->technicianRows(),
        ]);
    }

    /**
     * دفتر یک استادکار — همان چیزی که موقع درخواست برداشت باید چک شود.
     */
    public function ledger(Technician $technician)
    {
        $technician->load('user');

        $jobs = ServiceRequest::with(['customer', 'category'])
            ->where('technician_id', $technician->id)
            ->orderByDesc('id')->get();

        $earning = $jobs->whereIn('status', self::EARNING_STATUSES);

        $commissionPayments = Payment::where('user_id', $technician->user_id)
            ->where('type', 'commission')->orderByDesc('id')->get()
            ->map(fn ($p) => [
                'id' => $p->id,
                'amount' => (int) $p->amount,
                'status' => $p->status,
                'gateway' => $p->gateway,
                'ref_code' => $p->ref_code,
                'paid_at' => optional($p->paid_at)->toIso8601String(),
                'created_at' => optional($p->created_at)->toIso8601String(),
            ])->values();

        $withdrawals = Withdrawal::where('technician_id', $technician->id)
            ->orderByDesc('id')->get()
            ->map(fn ($w) => [
                'id' => $w->id,
                'amount' => (int) $w->amount,
                'iban' => $w->iban,
                'holder_name' => $w->holder_name,
                'status' => $w->status,
                'reference' => $w->reference,
                'admin_note' => $w->admin_note,
                'processed_at' => optional($w->processed_at)->toIso8601String(),
                'created_at' => optional($w->created_at)->toIso8601String(),
            ])->values();

        $revenue = $earning->sum(fn ($r) => (int) ($r->final_price ?? 0));
        $commission = $earning->sum(fn ($r) => Money::platformShare($r->final_price ?? 0));

        return response()->json([
            'technician' => [
                'id' => $technician->id,
                'user_id' => $technician->user_id,
                'name' => $technician->user?->name,
                'phone' => $technician->user?->phone,
                'verification_status' => $technician->verification_status,
                'rating' => (float) $technician->rating,
                'jobs_done' => (int) $technician->jobs_done,
                'balance' => (int) $technician->balance,
                'commission_due' => (int) $technician->commission_due,
            ],
            'summary' => [
                'jobs_total' => $jobs->count(),
                'jobs_completed' => $earning->count(),
                'revenue' => $revenue,
                'commission_total' => $commission,
                'technician_share' => $revenue - $commission,
                'commission_paid' => (int) $commissionPayments->where('status', 'success')->sum('amount'),
                'commission_due' => (int) $technician->commission_due,
                'cash_jobs' => $earning->filter(fn ($r) => ($r->settlement['method'] ?? null) === 'cash')->count(),
                'online_jobs' => $earning->filter(fn ($r) => ($r->settlement['method'] ?? null) === 'online')->count(),
                'withdrawn_paid' => (int) $withdrawals->where('status', 'paid')->sum('amount'),
                'withdrawn_pending' => (int) $withdrawals->where('status', 'pending')->sum('amount'),
            ],
            'jobs' => $jobs->map(fn ($r) => $this->projectRow($r))->values(),
            'commission_payments' => $commissionPayments,
            'withdrawals' => $withdrawals,
        ]);
    }

    /* ------------------------------------------------------------ کمکی‌ها */

    private function technicianRows()
    {
        $requests = ServiceRequest::whereNotNull('technician_id')->get()->groupBy('technician_id');

        $commissionPaid = Payment::where('type', 'commission')->where('status', 'success')
            ->get()->groupBy('user_id')->map(fn ($g) => (int) $g->sum('amount'));

        $pendingWithdrawals = Withdrawal::where('status', 'pending')
            ->get()->groupBy('technician_id');

        return Technician::with('user')->get()->map(function ($t) use ($requests, $commissionPaid, $pendingWithdrawals) {
            $jobs = $requests->get($t->id, collect());
            $earning = $jobs->whereIn('status', self::EARNING_STATUSES);
            $revenue = $earning->sum(fn ($r) => (int) ($r->final_price ?? 0));
            $pending = $pendingWithdrawals->get($t->id, collect());

            return [
                'id' => $t->id,
                'user_id' => $t->user_id,
                'name' => $t->user?->name,
                'phone' => $t->user?->phone,
                'verification_status' => $t->verification_status,
                'jobs_total' => $jobs->count(),
                'jobs_completed' => $earning->count(),
                'revenue' => $revenue,
                'commission_total' => $earning->sum(fn ($r) => Money::platformShare($r->final_price ?? 0)),
                'commission_paid' => $commissionPaid->get($t->user_id, 0),
                'commission_due' => (int) $t->commission_due,
                'balance' => (int) $t->balance,
                'withdrawals_pending' => (int) $pending->sum('amount'),
                'withdrawals_pending_count' => $pending->count(),
                'last_job_at' => optional($jobs->max('created_at'))->toIso8601String(),
            ];
        })->sortByDesc('commission_due')->values();
    }

    private function projectRow(ServiceRequest $r): array
    {
        $price = (int) ($r->final_price ?? 0);
        $counted = in_array($r->status, self::EARNING_STATUSES, true);

        return [
            'id' => $r->id,
            'title' => $r->title,
            'status' => $r->status,
            'category' => $r->category?->name,
            'city' => $r->address['city'] ?? null,
            'customer_name' => $r->customer?->name,
            'technician_id' => $r->technician_id,
            'technician_name' => $r->technician?->user?->name,
            'final_price' => $price,
            'paid_amount' => (int) $r->paid_amount,
            'commission' => Money::platformShare($price),
            'technician_share' => Money::technicianShare($price),
            'settlement_method' => $r->settlement['method'] ?? null,
            'settlement_status' => $r->settlement['status'] ?? null,
            // آیا این کار در جمعِ «درآمد کل» حساب شده؟
            'counted_in_revenue' => $counted,
            'created_at' => optional($r->created_at)->toIso8601String(),
            'completed_at' => optional($r->completed_at)->toIso8601String(),
        ];
    }

    private function paymentLabel(string $type): string
    {
        return match ($type) {
            'payment' => 'هزینه‌ی کار',
            'extra' => 'هزینه‌ی اضافه',
            'commission' => 'تسویه کمیسیون',
            default => $type,
        };
    }
}
