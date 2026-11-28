<?php

namespace App\Http\Controllers;

use App\Models\ServiceRequest;
use App\Models\Technician;
use App\Models\Withdrawal;
use App\Support\Notify;
use App\Support\Money;
use App\Support\TechnicianDocs;
use App\Support\Transform;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TechnicianController extends Controller
{
    private function tech(Request $req): Technician
    {
        $t = Technician::where('user_id', $req->user()->id)->first();
        abort_if(! $t, 404, 'پروفایل متخصص یافت نشد.');
        return $t;
    }

    public function profile(Request $req)
    {
        return response()->json(Transform::technician($this->tech($req), true));
    }

    public function updateProfile(Request $req)
    {
        $t = $this->tech($req);
        $patch = [];
        if ($req->has('category_ids')) {
            $patch['category_ids'] = array_map('intval', $req->input('category_ids', []));
        }
        foreach (['bio', 'provinces', 'cities'] as $f) {
            if ($req->has($f)) {
                $patch[$f] = $req->input($f);
            }
        }

        /*
         * مدارک روی دیسک می‌نشینند، نه داخل ستون. مدرکی که دوباره فرستاده
         * نشده دست‌نخورده می‌ماند، پس متخصص می‌تواند فقط یکی را اصلاح کند.
         */
        if ($req->has('documents')) {
            $patch['documents'] = TechnicianDocs::store(
                $t->id,
                $req->input('documents', []),
                $t->documents ?? [],
            );
        }
        if ($req->has('experience_years')) {
            $patch['experience_years'] = (int) $req->input('experience_years');
        }
        // بارگذاری مدارک جدید پس از رد شدن ⇒ بازگشت به صف بررسی
        if ($t->verification_status === 'rejected' && ! empty($req->input('documents'))) {
            $patch['verification_status'] = 'pending';
        }
        $t->update($patch);

        return response()->json(Transform::technician($t->fresh(), true));
    }

    public function earnings(Request $req)
    {
        $t = $this->tech($req);
        $jobs = ServiceRequest::where('technician_id', $t->id)->get();
        $done = $jobs->where('status', 'completed');
        $active = $jobs->whereIn('status', ['accepted', 'paid', 'in_progress']);

        $gross = $done->sum(fn ($r) => (int) ($r->final_price ?? 0));
        $net = $done->sum(fn ($r) => Money::technicianShare($r->final_price ?? 0));
        $fees = $done->sum(fn ($r) => Money::platformShare($r->final_price ?? 0));
        $monthStart = now()->startOfMonth();
        $thisMonth = $done->filter(fn ($r) => $r->completed_at && $r->completed_at->gte($monthStart))
            ->sum(fn ($r) => Money::technicianShare($r->final_price ?? 0));
        $pending = $active->sum(fn ($r) => Money::technicianShare($r->final_price ?? 0));

        $history = $done->sortByDesc('completed_at')->values()->map(fn ($r) => [
            'request_id' => $r->id,
            'title' => $r->title,
            'amount' => (int) $r->final_price,
            'share' => Money::technicianShare($r->final_price ?? 0),
            'method' => $r->settlement['method'] ?? 'online',
            'settled_at' => optional($r->completed_at)->toIso8601String(),
        ]);

        return response()->json([
            'balance' => (int) $t->balance,
            'commission_due' => (int) $t->commission_due,
            'iban' => $t->iban,
            'bank_holder_name' => $t->bank_holder_name,
            'is_blocked' => (int) $t->commission_due > 0,
            'gross' => $gross, 'net' => $net, 'fees' => $fees,
            'this_month' => $thisMonth, 'pending' => $pending,
            'jobs_done' => $done->count(), 'jobs_active' => $active->count(),
            'rating' => (float) $t->rating, 'reviews_count' => (int) $t->reviews_count,
            'history' => $history,
        ]);
    }

    /** لیست درخواست‌های تسویه‌ی خودِ استادکار */
    public function withdrawals(Request $req)
    {
        $t = $this->tech($req);
        return response()->json(
            $t->withdrawals()->latest()->get()->map(fn ($w) => Transform::withdrawal($w))
        );
    }

    /**
     * ثبت درخواست تسویه به حساب بانکی.
     *
     * مبلغ همان‌جا از balance کم می‌شود تا استادکار نتواند یک موجودی را دو بار
     * درخواست کند؛ اگر ادمین رد کند به balance برمی‌گردد. lockForUpdate جلوی
     * ثبت همزمان دو درخواست را می‌گیرد.
     */
    public function requestWithdrawal(Request $req)
    {
        $t = $this->tech($req);

        $data = $req->validate([
            'amount' => ['required', 'integer', 'min:100000'],
            'iban' => ['required', 'string', 'regex:/^\d{24}$/'],
            'holder_name' => ['required', 'string', 'min:3', 'max:120'],
        ], [
            'amount.min' => 'حداقل مبلغ تسویه ۱۰۰٬۰۰۰ تومان است.',
            'iban.regex' => 'شماره شبا باید دقیقاً ۲۴ رقم باشد (بدون IR).',
            'holder_name.min' => 'نام صاحب حساب را کامل وارد کن.',
        ]);

        abort_if((int) $t->commission_due > 0, 403, 'ابتدا بدهی کمیسیون خود را تسویه کن، سپس درخواست برداشت بده.');
        abort_if($t->withdrawals()->where('status', 'pending')->exists(), 422, 'یک درخواست تسویه‌ی در انتظار بررسی داری. تا تعیین تکلیف آن نمی‌توانی درخواست جدید ثبت کنی.');

        $w = DB::transaction(function () use ($t, $data) {
            $fresh = Technician::where('id', $t->id)->lockForUpdate()->first();
            abort_if($data['amount'] > (int) $fresh->balance, 422, 'مبلغ درخواستی از موجودی قابل برداشت بیشتر است.');

            $fresh->decrement('balance', $data['amount']);
            $fresh->update(['iban' => $data['iban'], 'bank_holder_name' => $data['holder_name']]);

            return Withdrawal::create([
                'technician_id' => $fresh->id,
                'amount' => $data['amount'],
                'iban' => $data['iban'],
                'holder_name' => $data['holder_name'],
                'status' => 'pending',
            ]);
        });

        Notify::push(1, 'withdrawal_requested', 'درخواست تسویه‌ی جدید',
            "استادکار «{$t->user->name}» درخواست تسویه‌ی " . number_format($data['amount']) . " تومان ثبت کرد.",
            '/admin/withdrawals');

        return response()->json(Transform::withdrawal($w), 201);
    }

    public function toggleAvailability(Request $req)
    {
        $t = $this->tech($req);
        $t->update(['is_available' => $req->boolean('value')]);
        return response()->json(Transform::technician($t->fresh(), true));
    }
}
