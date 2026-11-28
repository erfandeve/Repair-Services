<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use App\Models\ServiceRequest;
use App\Models\Technician;
use App\Support\Money;
use App\Support\Notify;
use App\Support\Transform;
use App\Support\Zibal;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;

/**
 * پرداخت — سه نوع تراکنش:
 *   payment    → کل هزینه‌ی کار، پس از پذیرش متخصص و قبل از شروع کار
 *   extra      → هزینه‌ی اضافه‌ای که مشتری پس از بازدید تایید کرده
 *   commission → بدهی کمیسیونِ متخصص بابت کارهایی که نقدی تسویه شده‌اند
 */
class PaymentController extends Controller
{
    private function make(?int $requestId, int $userId, string $type, int $amount): Payment
    {
        return Payment::create([
            'request_id' => $requestId,
            'user_id' => $userId,
            'type' => $type,
            'amount' => $amount,
            'gateway' => 'internal',
            'status' => 'pending',
            'ref_code' => 'OP-'.random_int(1000, 9999).'-'.random_int(10000, 99999),
        ]);
    }

    /** پرداخت کل هزینه (یا مابه‌التفاوتِ هزینه‌ی اضافه‌ی تاییدشده) */
    public function initiatePayment(Request $req)
    {
        $r = ServiceRequest::findOrFail($req->input('request_id'));
        abort_if($r->customer_id !== $req->user()->id, 403, 'این درخواست متعلق به شما نیست.');
        abort_if(! in_array($r->status, ['quoted', 'paid', 'in_progress']), 422, 'این درخواست در وضعیت قابل پرداخت نیست.');
        abort_if(! $r->terms_accepted, 422, 'ابتدا قوانین را بپذیرید.');

        // قیمت را استادکار اعلام می‌کند و تا مشتری تاییدش نکند پرداخت ممکن نیست
        if ($r->status === 'quoted') {
            abort_if(empty($r->quote['approved_at']), 422, 'ابتدا قیمت اعلام‌شده را تایید کنید.');
        }

        $due = max(0, (int) $r->final_price - (int) $r->paid_amount);
        abort_if($due <= 0, 422, 'مبلغ پرداخت‌نشده‌ای وجود ندارد.');

        $type = $r->status === 'quoted' ? 'payment' : 'extra';
        $p = $this->make($r->id, $req->user()->id, $type, $due);

        return $this->startGateway($p, $req->user());
    }

    public function initiateCommission(Request $req)
    {
        $t = Technician::where('user_id', $req->user()->id)->firstOrFail();
        abort_if((int) $t->commission_due <= 0, 422, 'بدهی کمیسیونی ندارید.');
        $p = $this->make(null, $req->user()->id, 'commission', (int) $t->commission_due);

        return $this->startGateway($p, $req->user());
    }

    /**
     * شروع پرداخت در درگاه زیبال.
     *
     * اگر درگاه تنظیم نشده باشد (محیط توسعه)، به صفحه‌ی شبیه‌ساز قبلی
     * برمی‌گردیم تا جریان کار روی لوکال قابل تست بماند.
     */
    private function startGateway(Payment $p, $user)
    {
        $panel = $p->type === 'commission' ? 'tech' : 'panel';

        if (! Zibal::enabled()) {
            return response()->json([
                'payment' => Transform::payment($p),
                'redirect_url' => "/{$panel}/payment/{$p->id}",
                'simulated' => true,
            ]);
        }

        $res = Zibal::request(
            amountToman: (int) $p->amount,
            callbackUrl: url('/api/payments/zibal/callback'),
            orderId: (string) $p->id,
            mobile: $user->phone ?? null,
            description: $p->request_id ? ('اوستاپ — درخواست #'.$p->request_id) : 'اوستاپ — تسویه کمیسیون',
        );

        if (! $res['ok']) {
            $p->update(['status' => 'failed', 'gateway' => 'zibal', 'gateway_message' => $res['error']]);
            abort(502, $res['error']);
        }

        $p->update(['gateway' => 'zibal', 'track_id' => $res['trackId']]);

        return response()->json([
            'payment' => Transform::payment($p->fresh()),
            'redirect_url' => $res['url'],
            'external' => true,
        ]);
    }

    /**
     * بازگشت از درگاه زیبال.
     *
     * زیبال با GET و پارامترهای trackId/success/orderId برمی‌گردد. تایید
     * نهایی حتماً باید سمت سرور با verify انجام شود — به success موجود در
     * URL نمی‌شود اعتماد کرد.
     */
    public function zibalCallback(Request $req)
    {
        $trackId = (int) $req->query('trackId');
        $p = $trackId ? Payment::where('track_id', $trackId)->first() : null;

        if (! $p) {
            return redirect('/panel/payments?status=notfound');
        }

        $panel = $p->type === 'commission' ? 'tech' : 'panel';
        $back = $p->request_id ? "/{$panel}/requests/{$p->request_id}" : "/{$panel}/payments";
        if ($p->type === 'commission') {
            $back = '/tech/wallet';
        }

        if ($p->status === 'success') {
            return redirect($back.'?payment=already');
        }

        if (! $req->boolean('success')) {
            $p->update(['status' => 'failed', 'gateway_message' => 'پرداخت توسط کاربر لغو شد یا ناموفق بود.']);
            return redirect($back.'?payment=failed');
        }

        $v = Zibal::verify($trackId);

        if (! $v['ok']) {
            if (! empty($v['alreadyVerified'])) {
                return redirect($back.'?payment=already');
            }
            $p->update(['status' => 'failed', 'gateway_message' => $v['error']]);
            return redirect($back.'?payment=failed');
        }

        // مبلغ برگشتی باید دقیقاً با مبلغ تراکنش بخواند
        if ((int) $v['amountToman'] !== (int) $p->amount) {
            $p->update(['status' => 'failed', 'gateway_message' => 'مبلغ تاییدشده با مبلغ تراکنش مطابقت ندارد.']);
            return redirect($back.'?payment=mismatch');
        }

        $this->settlePayment($p, $v['refNumber'] ?? null, $v['cardMask'] ?? null);

        return redirect($back.'?payment=success');
    }

    public function show($id)
    {
        $p = Payment::findOrFail($id);
        $data = Transform::payment($p);
        $data['request'] = $p->request_id ? Transform::request($p->request) : null;

        return response()->json($data);
    }

    public function verify(Request $req, $id)
    {
        $p = Payment::findOrFail($id);
        abort_if($p->status !== 'pending', 422, 'این تراکنش قبلاً نهایی شده است.');

        if (! $req->boolean('success', true)) {
            $p->update(['status' => 'failed']);

            return $this->respond($p);
        }

        $this->settlePayment($p, null, $req->input('card_mask', '6219-****-****-4471'));

        return $this->respond($p->fresh());
    }

    /**
     * ثبت نهایی یک پرداخت موفق.
     *
     * هم درگاه واقعی و هم شبیه‌ساز توسعه از همین متد عبور می‌کنند تا منطق
     * مالی فقط یک جا باشد. داخل تراکنش اجرا می‌شود تا اگر چیزی شکست،
     * موجودی و وضعیت نیمه‌کاره نماند.
     */
    private function settlePayment(Payment $p, ?string $refNumber, ?string $cardMask): void
    {
        DB::transaction(function () use ($p, $refNumber, $cardMask) {
            $p->update([
                'status' => 'success',
                'ref_number' => $refNumber,
                'card_mask' => $cardMask,
                'paid_at' => now(),
            ]);

            $r = $p->request;

            /* ── پرداخت هزینه‌ی کار (کامل یا هزینه‌ی اضافه) ── */
            if (in_array($p->type, ['payment', 'extra']) && $r) {
                $r->paid_amount = (int) $r->paid_amount + (int) $p->amount;
                if ($r->status === 'quoted') {
                    $r->status = 'paid';
                    $r->settlement = ['method' => 'online', 'status' => 'success', 'confirmed_at' => now()->toIso8601String()];
                }
                $r->save();
            }

            /* ── پرداخت بدهی کمیسیون توسط متخصص ── */
            if ($p->type === 'commission') {
                if ($t = Technician::where('user_id', $p->user_id)->lockForUpdate()->first()) {
                    $t->commission_due = max(0, (int) $t->commission_due - (int) $p->amount);
                    $t->save();
                }
            }
        });

        // اعلان‌ها بیرون از تراکنش، تا شکستشان روی پرداخت اثر نگذارد
        $r = $p->request;
        if (in_array($p->type, ['payment', 'extra']) && $r) {
            if ($tech = $r->technician) {
                Notify::push($tech->user_id, 'payment_received',
                    $p->type === 'extra' ? 'هزینه‌ی اضافه پرداخت شد' : 'مشتری هزینه را پرداخت کرد',
                    "«{$r->title}» — می‌توانید کار را شروع کنید.", "/tech/jobs/{$r->id}");
            }
            Notify::push($r->customer_id, 'payment_done', 'پرداخت موفق',
                "هزینه‌ی «{$r->title}» پرداخت شد و تا پایان کار نزد اوستاپ امانت می‌ماند.",
                "/panel/requests/{$r->id}");
        }

        if ($p->type === 'commission') {
            Notify::push($p->user_id, 'commission_cleared', 'بدهی کمیسیون تسویه شد',
                'حساب شما تسویه شد. اکنون می‌توانید کار جدید بپذیرید.', '/tech/available');
        }
    }

    private function respond(Payment $p)
    {
        $data = Transform::payment($p);
        $data['request'] = $p->request_id ? Transform::request($p->request()->first()) : null;

        return response()->json($data);
    }

    public function listUser(Request $req)
    {
        return response()->json(
            Payment::where('user_id', $req->user()->id)->orderByDesc('created_at')->get()->map(function ($p) {
                $d = Transform::payment($p);
                $d['request'] = $p->request_id ? ['id' => $p->request?->id, 'title' => $p->request?->title] : null;

                return $d;
            })
        );
    }
}
