<?php

namespace App\Http\Controllers;

use App\Models\ServiceRequest;
use App\Models\Technician;
use App\Models\Violation;
use App\Support\Money;
use App\Support\Notify;
use App\Support\RequestImages;
use App\Support\Transform;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RequestController extends Controller
{
    private function tech(Request $req): Technician
    {
        $t = Technician::where('user_id', $req->user()->id)->first();
        abort_if(! $t, 404, 'پروفایل متخصص یافت نشد.');
        return $t;
    }

    private function ownedRequest(Request $req, $id): ServiceRequest
    {
        $r = ServiceRequest::findOrFail($id);
        abort_if($r->customer_id !== $req->user()->id, 403, 'این درخواست متعلق به شما نیست.');
        return $r;
    }

    /* --------------------------------------------------------------- مشتری */

    public function create(Request $req)
    {
        $data = $req->validate([
            'category_id' => 'required|exists:categories,id',
            'service' => 'nullable|string',
            'title' => 'required|string|min:5',
            'description' => 'required|string|min:20',
            // فقط یک تصویر. base64 فقط در همین درخواست می‌آید و بلافاصله روی
            // دیسک نوشته می‌شود؛ داخل دیتابیس نمی‌ماند.
            'images' => 'array|max:1',
            'images.*' => 'string|max:4000000',
            'address' => 'required|array',
        ], [
            'images.max' => 'فقط یک تصویر می‌توانید آپلود کنید.',
            'images.*.max' => 'حجم تصویر بیش از حد مجاز است (حداکثر ۳ مگابایت).',
        ]);

        $r = ServiceRequest::create([
            'customer_id' => $req->user()->id,
            'category_id' => $data['category_id'],
            'service' => $data['service'] ?? null,
            'title' => $data['title'],
            'description' => $data['description'],
            'images' => [],
            'address' => $data['address'],
            'status' => 'pending',
            'visit' => ['status' => 'none'],
            'extra_requests' => [],
            'progress_notes' => [],
        ]);

        /*
         * تصویر بعد از ساختِ ردیف ذخیره می‌شود چون نام پوشه‌اش شناسه‌ی همین
         * درخواست است. در ستون فقط نشانگر کوتاه می‌نشیند، نه خودِ base64.
         */
        if (! empty($data['images'])) {
            $r->update(['images' => RequestImages::store($r->id, $data['images'])]);
        }

        // اعلان به متخصصان هم‌تخصص و هم‌منطقه‌ی آزاد
        $city = $data['address']['city'] ?? null;
        $province = $data['address']['province'] ?? null;
        Technician::where('verification_status', 'approved')
            ->where('is_available', true)->where('commission_due', 0)->get()
            ->filter(fn ($t) => in_array($r->category_id, $t->category_ids ?? [])
                && (in_array($city, $t->cities ?? []) || in_array($province, $t->provinces ?? [])))
            ->each(fn ($t) => Notify::push($t->user_id, 'new_request', 'درخواست جدید در حوزه تخصص شما',
                "{$r->title} — {$city}", '/tech/available'));

        return response()->json(Transform::request($r));
    }

    public function listCustomer(Request $req)
    {
        $q = ServiceRequest::where('customer_id', $req->user()->id)->orderByDesc('id');
        if (($s = $req->input('status')) && $s !== 'all') {
            $q->where('status', $s);
        }
        $p = $q->paginate((int) $req->input('per_page', 8), ['*'], 'page', (int) $req->input('page', 1));

        return response()->json([
            'data' => collect($p->items())->map(fn ($r) => Transform::requestSummary($r)),
            'meta' => ['current_page' => $p->currentPage(), 'per_page' => $p->perPage(), 'total' => $p->total(), 'last_page' => $p->lastPage()],
        ]);
    }

    /**
     * جزئیات کامل یک درخواست (شامل تصویر).
     *
     * فقط صاحب درخواست، متخصصِ پذیرفته و ادمین دسترسی دارند؛ وگرنه هر کاربری
     * می‌توانست با حدس زدن شناسه، آدرس و تلفن مشتری‌های دیگر را بخواند.
     */
    public function show(Request $req, $id)
    {
        $r = ServiceRequest::findOrFail($id);
        $user = $req->user();

        $allowed = $user->role === 'admin'
            || $r->customer_id === $user->id
            || ($r->technician_id && optional(Technician::find($r->technician_id))->user_id === $user->id);

        abort_if(! $allowed, 403, 'دسترسی به این درخواست ندارید.');

        return response()->json(Transform::request($r));
    }

    public function cancel(Request $req, $id)
    {
        $r = $this->ownedRequest($req, $id);
        abort_if(! in_array($r->status, ['pending', 'accepted']), 422, 'پس از پرداخت بیعانه، لغو فقط از طریق پشتیبانی ممکن است.');
        $r->update(['status' => 'cancelled', 'cancel_reason' => $req->input('reason')]);
        if ($r->technician) {
            Notify::push($r->technician->user_id, 'request_cancelled', 'درخواست لغو شد', "مشتری درخواست «{$r->title}» را لغو کرد.", '/tech/jobs');
        }
        return response()->json(Transform::request($r->fresh()));
    }

    public function acceptTerms(Request $req, $id)
    {
        $r = $this->ownedRequest($req, $id);
        abort_if(! in_array($r->status, ['accepted', 'quoted']), 422, 'این درخواست در وضعیت مناسب برای پذیرش قوانین نیست.');
        $r->update(['terms_accepted' => true]);
        return response()->json(Transform::request($r->fresh()));
    }

    public function respondVisit(Request $req, $id)
    {
        $r = $this->ownedRequest($req, $id);
        abort_if(($r->visit['status'] ?? 'none') !== 'requested', 422, 'درخواست بازدید فعالی وجود ندارد.');
        $accept = $req->boolean('accept');
        $visit = $r->visit;
        $visit['status'] = $accept ? 'accepted' : 'rejected';
        $visit['responded_at'] = now()->toIso8601String();
        $r->update(['visit' => $visit]);

        if ($r->technician) {
            Notify::push($r->technician->user_id, 'visit_response', $accept ? 'بازدید تایید شد' : 'بازدید رد شد',
                $accept ? "مشتری با بازدید حضوری «{$r->title}» موافقت کرد." : "مشتری با بازدید «{$r->title}» موافقت نکرد.",
                "/tech/jobs/{$r->id}");
        }
        return response()->json(Transform::request($r->fresh()));
    }

    public function respondExtra(Request $req, $id)
    {
        $r = $this->ownedRequest($req, $id);
        $extraId = $req->input('extra_id');
        $approve = $req->boolean('approve');
        $extras = $r->extra_requests ?? [];
        $found = false;
        foreach ($extras as &$e) {
            if (($e['id'] ?? null) === $extraId && ($e['status'] ?? null) === 'pending') {
                $e['status'] = $approve ? 'approved' : 'rejected';
                $e['responded_at'] = now()->toIso8601String();
                $found = true;
                if ($approve) {
                    $r->final_price = (int) ($r->final_price ?? 0) + (int) $e["amount"];
                }
                break;
            }
        }
        unset($e);
        abort_if(! $found, 422, 'درخواست هزینه‌ی فعالی یافت نشد.');
        $r->extra_requests = $extras;
        $r->save();

        if ($r->technician) {
            Notify::push($r->technician->user_id, 'extra_response', $approve ? 'هزینه اضافه تایید شد' : 'هزینه اضافه رد شد',
                $approve ? "مشتری هزینه‌ی اضافه‌ی «{$r->title}» را تایید کرد." : "مشتری هزینه‌ی اضافه‌ی «{$r->title}» را رد کرد.",
                "/tech/jobs/{$r->id}");
        }
        return response()->json(Transform::request($r->fresh()));
    }

    public function reportViolation(Request $req, $id)
    {
        $r = $this->ownedRequest($req, $id);
        $data = $req->validate(['type' => 'required|string', 'description' => 'required|string|min:10']);
        Violation::create([
            'request_id' => $r->id, 'customer_id' => $req->user()->id,
            'technician_id' => $r->technician_id, 'type' => $data['type'],
            'description' => $data['description'], 'status' => 'open',
        ]);
        Notify::push(1, 'violation_reported', 'گزارش تخلف جدید',
            "مشتری برای درخواست «{$r->title}» تخلف ثبت کرد: {$data['type']}", "/admin/requests?q={$r->id}");
        return response()->json(Transform::request($r->fresh()));
    }

    /** مشتری اعلام می‌کند کل هزینه را نقدی به استادکار می‌دهد */
    public function settleCash(Request $req, $id)
    {
        $r = $this->ownedRequest($req, $id);
        abort_if($r->status !== 'quoted', 422, 'ابتدا باید استادکار قیمت را اعلام کند.');
        abort_if(empty($r->quote['approved_at']), 422, 'ابتدا قیمت اعلام‌شده را تایید کنید.');
        abort_if(! $r->terms_accepted, 422, 'ابتدا قوانین را بپذیرید.');
        abort_if(($r->settlement['status'] ?? null) === 'success', 422, 'این درخواست قبلاً پرداخت شده است.');

        $r->update(['settlement' => ['method' => 'cash', 'status' => 'awaiting_confirm', 'declared_at' => now()->toIso8601String()]]);
        if ($r->technician) {
            Notify::push($r->technician->user_id, 'cash_declared', 'مشتری اعلام پرداخت نقدی کرد',
                "آیا کل هزینه‌ی «{$r->title}» را نقدی دریافت کردید؟ لطفاً تایید کنید.", "/tech/jobs/{$r->id}");
        }
        return response()->json(Transform::request($r->fresh()));
    }

    /* --------------------------------------------------------------- متخصص */

    public function available(Request $req)
    {
        $t = $this->tech($req);
        abort_if($t->verification_status !== 'approved', 403, 'حساب شما هنوز توسط مدیر تایید نشده است.');

        $rows = ServiceRequest::where('status', 'pending')->orderByDesc('id')->get()
            ->filter(fn ($r) => in_array($r->category_id, $t->category_ids ?? [])
                && (in_array($r->address['city'] ?? null, $t->cities ?? [])
                    || in_array($r->address['province'] ?? null, $t->provinces ?? [])));

        if ($cid = $req->input('category_id')) {
            $rows = $rows->where('category_id', (int) $cid);
        }

        return response()->json($rows->values()->map(fn ($r) => Transform::requestSummary($r)));
    }

    public function accept(Request $req, $id)
    {
        $t = $this->tech($req);
        abort_if($t->verification_status !== 'approved', 403, 'حساب شما هنوز تایید نشده است.');
        abort_if((int) $t->commission_due > 0, 403, 'ابتدا بدهی کمیسیون تسویه‌های نقدی خود را پرداخت کنید، سپس کار جدید بپذیرید.');

        $result = DB::transaction(function () use ($id, $t, $req) {
            /** @var ServiceRequest $r */
            $r = ServiceRequest::where('id', $id)->lockForUpdate()->firstOrFail();
            abort_if($r->status !== 'pending' || $r->technician_id, 409, 'این درخواست پیش‌تر توسط متخصص دیگری پذیرفته شده است.');
            abort_if(! in_array($r->category_id, $t->category_ids ?? []), 403, 'این درخواست خارج از حوزه تخصص شماست.');

            $start = $req->filled('start_date') ? \Carbon\Carbon::parse($req->input('start_date')) : now()->addDay();
            $days = max(1, (int) $req->input('days', 1));

            /*
             * قیمت اینجا ست نمی‌شود. استادکار پس از پذیرش، یا مستقیم قیمت
             * اعلام می‌کند یا اول درخواست بازدید می‌دهد و بعد قیمت می‌گذارد.
             */
            $r->update([
                'status' => 'accepted',
                'technician_id' => $t->id,
                'accepted_at' => now(),
                'timeline' => ['start_date' => $start->toIso8601String(), 'end_date' => $start->copy()->addDays($days)->toIso8601String(), 'days' => $days],
            ]);
            return $r;
        });

        Notify::push($result->customer_id, 'awaiting_terms', 'متخصص پیدا شد!',
            "{$req->user()->name} درخواست «{$result->title}» را پذیرفت. برای دیدن اطلاعات او قوانین را بپذیرید؛ سپس قیمت را اعلام می‌کند.",
            "/panel/requests/{$result->id}");

        return response()->json(Transform::request($result->fresh()));
    }

    /**
     * اعلام قیمت توسط استادکار.
     *
     * می‌تواند بلافاصله پس از پذیرش انجام شود، یا پس از بازدید حضوری.
     * تا وقتی مشتری تایید نکند، هیچ پرداختی ممکن نیست. استادکار می‌تواند
     * قیمت را اصلاح کند؛ در آن صورت تایید قبلی باطل می‌شود.
     */
    public function submitQuote(Request $req, $id)
    {
        $r = $this->techJob($req, $id);
        abort_if(! in_array($r->status, ['accepted', 'quoted']), 422, 'در این مرحله امکان اعلام قیمت نیست.');

        $data = $req->validate([
            'labor' => ['required', 'integer', 'min:0'],
            'parts' => ['nullable', 'integer', 'min:0'],
            'note' => ['nullable', 'string', 'max:500'],
            'days' => ['nullable', 'integer', 'min:1', 'max:60'],
        ], [
            'labor.required' => 'دستمزد را وارد کنید.',
        ]);

        $labor = (int) $data['labor'];
        $parts = (int) ($data['parts'] ?? 0);
        $amount = $labor + $parts;
        abort_if($amount < 10000, 422, 'مبلغ اعلام‌شده معتبر نیست.');

        $patch = [
            'status' => 'quoted',
            'final_price' => $amount,
            'quote' => [
                'amount' => $amount,
                'labor' => $labor,
                'parts' => $parts,
                'note' => $data['note'] ?? null,
                'submitted_at' => now()->toIso8601String(),
                'approved_at' => null,
                'rejected_at' => null,
                'reject_reason' => null,
            ],
        ];

        if (! empty($data['days'])) {
            $start = now()->addDay();
            $patch['timeline'] = [
                'start_date' => $start->toIso8601String(),
                'end_date' => $start->copy()->addDays((int) $data['days'])->toIso8601String(),
                'days' => (int) $data['days'],
            ];
        }

        $r->update($patch);

        Notify::push($r->customer_id, 'quote_submitted', 'استادکار قیمت را اعلام کرد',
            "برای «{$r->title}» مبلغ ".number_format($amount)." تومان اعلام شد. بررسی و تایید کنید.",
            "/panel/requests/{$r->id}");

        return response()->json(Transform::request($r->fresh()));
    }

    /** مشتری قیمت اعلام‌شده را می‌پذیرد — پس از این می‌تواند پرداخت کند */
    public function approveQuote(Request $req, $id)
    {
        $r = $this->ownedRequest($req, $id);
        abort_if($r->status !== 'quoted', 422, 'قیمتی برای تایید وجود ندارد.');
        abort_if(! empty($r->quote['approved_at']), 422, 'این قیمت قبلاً تایید شده است.');

        $q = $r->quote;
        $q['approved_at'] = now()->toIso8601String();
        $q['rejected_at'] = null;
        $q['reject_reason'] = null;
        $r->update(['quote' => $q]);

        if ($t = $r->technician) {
            Notify::push($t->user_id, 'quote_approved', 'مشتری قیمت را تایید کرد',
                "«{$r->title}» — منتظر پرداخت مشتری باشید.", "/tech/jobs/{$r->id}");
        }

        return response()->json(Transform::request($r->fresh()));
    }

    /** مشتری قیمت را رد می‌کند — استادکار می‌تواند قیمت تازه بدهد */
    public function rejectQuote(Request $req, $id)
    {
        $r = $this->ownedRequest($req, $id);
        abort_if($r->status !== 'quoted', 422, 'قیمتی برای رد کردن وجود ندارد.');
        abort_if(! empty($r->quote['approved_at']), 422, 'این قیمت تایید شده و قابل رد نیست.');

        $reason = $req->validate(['reason' => ['nullable', 'string', 'max:500']])['reason'] ?? null;

        $q = $r->quote;
        $q['rejected_at'] = now()->toIso8601String();
        $q['reject_reason'] = $reason;
        // به مرحله‌ی قبل برمی‌گردد تا استادکار بتواند قیمت تازه بدهد
        $r->update(['quote' => $q, 'status' => 'accepted', 'final_price' => null]);

        if ($t = $r->technician) {
            Notify::push($t->user_id, 'quote_rejected', 'مشتری قیمت را نپذیرفت',
                "«{$r->title}»".($reason ? " — دلیل: {$reason}" : '').' می‌توانید قیمت تازه اعلام کنید.',
                "/tech/jobs/{$r->id}");
        }

        return response()->json(Transform::request($r->fresh()));
    }

    public function requestVisit(Request $req, $id)
    {
        $r = $this->techJob($req, $id);
        abort_if(! in_array($r->status, ['accepted', 'quoted']), 422, 'درخواست بازدید فقط پیش از پرداخت مشتری ممکن است.');
        $r->update(['visit' => ['status' => 'requested', 'requested_at' => now()->toIso8601String(), 'responded_at' => null]]);
        Notify::push($r->customer_id, 'visit_requested', 'متخصص تقاضای بازدید حضوری دارد',
            "برای «{$r->title}» متخصص می‌خواهد ابتدا حضوری بازدید کند. موافقت می‌کنید؟", "/panel/requests/{$r->id}");
        return response()->json(Transform::request($r->fresh()));
    }

    public function requestExtra(Request $req, $id)
    {
        $r = $this->techJob($req, $id);
        abort_if(in_array($r->status, ['completed', 'cancelled']), 422, 'در این مرحله امکان ثبت هزینه‌ی اضافه نیست.');
        $extras = $r->extra_requests ?? [];
        foreach ($extras as $e) {
            abort_if(($e['status'] ?? null) === 'pending', 422, 'یک درخواست هزینه‌ی در انتظار تایید دارید.');
        }
        $amount = (int) $req->input('amount');
        abort_if($amount < 10000, 422, 'مبلغ اضافه معتبر نیست.');
        $extras[] = [
            'id' => 'ex_'.uniqid(),
            'amount' => $amount,
            'reason' => $req->input('reason'),
            'status' => 'pending',
            'created_at' => now()->toIso8601String(),
        ];
        $r->update(['extra_requests' => $extras]);
        Notify::push($r->customer_id, 'extra_requested', 'متخصص درخواست هزینه‌ی بیشتر دارد',
            "برای «{$r->title}» مبلغ اضافه‌ای درخواست شد. برای بررسی و تایید وارد شوید.", "/panel/requests/{$r->id}");
        return response()->json(Transform::request($r->fresh()));
    }

    public function start(Request $req, $id)
    {
        $r = $this->techJob($req, $id);
        abort_if($r->status !== 'paid', 422, 'تا پرداخت هزینه توسط مشتری، امکان شروع کار نیست.');
        abort_if((int) $r->paid_amount < (int) ($r->final_price ?? 0), 422, 'مشتری هنوز هزینه‌ی اضافه را پرداخت نکرده است.');
        foreach ($r->extra_requests ?? [] as $e) {
            abort_if(($e['status'] ?? null) === 'pending', 422, 'ابتدا تکلیف درخواست هزینه‌ی اضافه مشخص شود.');
        }
        $r->update(['status' => 'in_progress', 'started_at' => now(), 'progress' => 10]);
        Notify::push($r->customer_id, 'job_started', 'کار شروع شد', "متخصص کار «{$r->title}» را آغاز کرد.", "/panel/requests/{$r->id}");
        return response()->json(Transform::request($r->fresh()));
    }

    public function progress(Request $req, $id)
    {
        $r = $this->techJob($req, $id);
        abort_if($r->status !== 'in_progress', 422, 'کار در وضعیت «در حال انجام» نیست.');
        $value = max(0, min(99, (int) $req->input('progress')));
        $notes = $r->progress_notes ?? [];
        if ($note = $req->input('note')) {
            $notes[] = ['note' => $note, 'progress' => $value, 'at' => now()->toIso8601String()];
        }
        $r->update(['progress' => $value, 'progress_notes' => $notes]);
        Notify::push($r->customer_id, 'job_progress', 'پیشرفت کار به‌روزرسانی شد', "«{$r->title}» — {$value}٪ پیشرفت", "/panel/requests/{$r->id}");
        return response()->json(Transform::request($r->fresh()));
    }

    public function finish(Request $req, $id)
    {
        $r = $this->techJob($req, $id);
        $t = $this->tech($req);
        abort_if($r->status !== 'in_progress', 422, 'کار در وضعیت «در حال انجام» نیست.');
        // هزینه‌ی اضافه‌ی تاییدشده باید پیش از بستن کار پرداخت شده باشد
        abort_if((int) $r->paid_amount < (int) ($r->final_price ?? 0), 422,
            'مشتری هنوز هزینه‌ی اضافه را پرداخت نکرده است؛ تا پرداخت آن نمی‌توان کار را بست.');
        $notes = $r->progress_notes ?? [];
        if ($note = $req->input('note')) {
            $notes[] = ['note' => $note, 'progress' => 100, 'at' => now()->toIso8601String()];
        }
        $r->update(['status' => 'completed', 'completed_at' => now(), 'progress' => 100, 'progress_notes' => $notes]);

        // پول از قبل گرفته شده؛ با پایان کار سهم متخصص آزاد می‌شود
        $t->increment('jobs_done');
        if (($r->settlement['method'] ?? null) !== 'cash') {
            $t->increment('balance', Money::technicianShare($r->final_price ?? 0));
        }

        Notify::push($r->customer_id, 'job_finished', 'کار به پایان رسید',
            "«{$r->title}» تمام شد. لطفاً به استادکار امتیاز دهید.", "/panel/requests/{$r->id}");
        Notify::push($t->user_id, 'job_settled', 'کار تکمیل شد',
            ($r->settlement['method'] ?? null) === 'cash'
                ? "«{$r->title}» بسته شد."
                : "سهم شما از «{$r->title}» به کیف پول اضافه شد.",
            '/tech/wallet');

        return response()->json(Transform::request($r->fresh()));
    }

    public function confirmCash(Request $req, $id)
    {
        $r = $this->techJob($req, $id);
        abort_if(($r->settlement['method'] ?? null) !== 'cash' || ($r->settlement['status'] ?? null) !== 'awaiting_confirm', 422, 'پرداخت نقدیِ در انتظاری وجود ندارد.');
        $received = $req->boolean('received');
        $settlement = $r->settlement;

        if (! $received) {
            $settlement['status'] = 'disputed';
            $r->update(['settlement' => $settlement]);
            Notify::push($r->customer_id, 'cash_disputed', 'استادکار دریافت وجه را تایید نکرد', "درباره‌ی پرداخت «{$r->title}» اختلاف ثبت شد؛ پشتیبانی پیگیری می‌کند.", "/panel/requests/{$r->id}");
            Notify::push(1, 'cash_disputed', 'اختلاف در پرداخت نقدی', "درخواست «{$r->title}»: مشتری اعلام پرداخت نقدی کرد اما استادکار تایید نکرد.", "/admin/requests?q={$r->id}");
            return response()->json(Transform::request($r->fresh()));
        }

        $price = (int) ($r->final_price ?? 0);
        $debt = Money::cashDebt($price);
        $settlement['status'] = 'success';
        $settlement['confirmed_at'] = now()->toIso8601String();
        // کل پول نقدی به دست متخصص رسیده ⇒ درخواست پرداخت‌شده محسوب می‌شود
        $r->update(['settlement' => $settlement, 'status' => 'paid', 'paid_amount' => $price]);

        $t = $this->tech($req);
        $t->increment('commission_due', $debt);

        Notify::push($t->user_id, 'commission_debt', 'بدهی کمیسیون ثبت شد',
            'بابت پرداخت نقدی «'.$r->title.'»، '.number_format($debt).' تومان کمیسیون بدهکار شدید. تا پرداخت آن نمی‌توانید کار جدید بپذیرید.',
            '/tech/wallet');

        return response()->json(Transform::request($r->fresh()));
    }

    public function technicianJobs(Request $req)
    {
        $t = $this->tech($req);
        $q = ServiceRequest::where('technician_id', $t->id)->orderByDesc('id');
        if (($s = $req->input('status')) && $s !== 'all') {
            $q->where('status', $s);
        }
        return response()->json($q->get()->map(fn ($r) => Transform::requestSummary($r)));
    }

    private function techJob(Request $req, $id): ServiceRequest
    {
        $t = $this->tech($req);
        $r = ServiceRequest::findOrFail($id);
        abort_if($r->technician_id !== $t->id, 403, 'دسترسی به این درخواست ندارید.');
        return $r;
    }
}
