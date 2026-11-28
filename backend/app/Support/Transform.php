<?php

namespace App\Support;

use App\Models\Category;
use App\Models\Payment;
use App\Models\Review;
use App\Models\ServiceRequest;
use App\Models\Technician;
use App\Models\Ticket;
use App\Models\User;

/**
 * تبدیل مدل‌ها به همان شکلِ JSON که فرانت‌اند انتظار دارد
 * (معادل src/services/_helpers.js). هدف: بدون تغییر UI، فقط منبع داده عوض شود.
 */
class Transform
{
    public static function user(?User $u, bool $withTechnician = false): ?array
    {
        if (! $u) {
            return null;
        }
        $data = [
            'id' => $u->id,
            'name' => $u->name,
            'email' => $u->email,
            'phone' => $u->phone,
            'role' => $u->role,
            'status' => $u->status,
            'avatar' => $u->avatar,
            'created_at' => optional($u->created_at)->toIso8601String(),
            'addresses' => $u->addresses->map(fn ($a) => [
                'id' => $a->id,
                'title' => $a->title,
                'country' => $a->country,
                'province' => $a->province,
                'city' => $a->city,
                'line' => $a->line,
                'postal_code' => $a->postal_code,
                'lat' => $a->lat,
                'lng' => $a->lng,
            ])->all(),
        ];
        if ($withTechnician && $u->role === 'technician') {
            $data['technician'] = self::technician($u->technician);
        }
        return $data;
    }

    /**
     * خلاصه‌ی متخصص برای لیست‌ها — بدون مدارک.
     *
     * مدارک هم مثل عکس‌های درخواست base64 هستند و در لیست نمایش داده
     * نمی‌شوند؛ فقط در صفحه‌ی تایید مدارک لازم‌اند.
     */
    public static function technicianSummary($t): ?array
    {
        $d = self::technician($t, true);
        if (! $d) {
            return null;
        }
        $d['documents_count'] = count($t->documents ?? []);
        $d['documents'] = [];

        return $d;
    }

    /**
     * @param bool $private مدارک هویتی، کد ملی، شماره و اطلاعات مالی فقط وقتی
     *                      برگردانده می‌شوند که بیننده خودِ متخصص یا ادمین باشد.
     *                      مسیرهای عمومی (مثل «برترین استادکاران») نباید اینها را ببینند.
     */
    public static function technician(?Technician $t, bool $private = false): ?array
    {
        if (! $t) {
            return null;
        }
        $u = $t->user;
        $categories = Category::whereIn('id', $t->category_ids ?? [])->get()
            ->map(fn ($c) => self::category($c))->all();

        return [
            'id' => $t->id,
            'user_id' => $t->user_id,
            'category_ids' => $t->category_ids ?? [],
            'experience_years' => (int) $t->experience_years,
            'bio' => $t->bio,
            'provinces' => $t->provinces ?? [],
            'cities' => $t->cities ?? [],
            'documents' => $private ? TechnicianDocs::urls($t->documents ?? []) : [],
            'missing_documents' => $private ? TechnicianDocs::missing($t->documents ?? []) : [],
            'national_code' => $private ? $t->national_code : null,
            'verification_status' => $t->verification_status,
            'verification_note' => $private ? $t->verification_note : null,
            'rating' => (float) $t->rating,
            'reviews_count' => (int) $t->reviews_count,
            'jobs_done' => (int) $t->jobs_done,
            // موجودی و بدهی کمیسیون، اطلاعات مالی خصوصی‌اند
            'balance' => $private ? (int) $t->balance : 0,
            'commission_due' => $private ? (int) $t->commission_due : 0,
            'is_available' => (bool) $t->is_available,
            'is_blocked' => (int) $t->commission_due > 0,
            'name' => $u?->name,
            'phone' => $u?->phone,
            'avatar' => $u?->avatar,
            'account_status' => $u?->status,
            'user' => self::user($u),
            'categories' => $categories,
        ];
    }

    public static function category(?Category $c): ?array
    {
        if (! $c) {
            return null;
        }
        return [
            'id' => $c->id,
            'name' => $c->name,
            'slug' => $c->slug,
            'icon' => $c->icon,
            'color' => $c->color,
            'description' => $c->description,
            'base_price' => (int) $c->base_price,
            'services' => $c->services ?? [],
            'is_active' => (bool) $c->is_active,
        ];
    }

    /**
     * خلاصه‌ی درخواست برای لیست‌ها.
     *
     * تصویرها روی دیسک‌اند و به URL امضاشده تبدیل می‌شوند، ولی ردیف‌های
     * قدیمی ممکن است هنوز base64 چندمگابایتی داشته باشند؛ در لیست‌ها فقط
     * تصویرهای سبک فرستاده می‌شوند تا پاسخ هیچ‌وقت سنگین نشود.
     */
    public static function requestSummary(?ServiceRequest $r): ?array
    {
        $d = self::request($r);
        if (! $d) {
            return null;
        }
        $d['images_count'] = count($r->images ?? []);
        $d['images'] = RequestImages::lightUrls($r->images ?? []);

        return $d;
    }

    public static function request(?ServiceRequest $r): ?array
    {
        if (! $r) {
            return null;
        }
        /*
         * قیمت فقط از final_price می‌آید؛ بودجه‌ی مشتری صرفاً یک عدد راهنما
         * برای استادکار است و هیچ‌وقت به‌عنوان قیمت واقعی استفاده نمی‌شود.
         * تا وقتی استادکار قیمت اعلام نکرده، قیمت صفر است.
         */
        $price = (int) ($r->final_price ?? 0);
        $extras = $r->extra_requests ?? [];
        $activeExtra = null;
        foreach ($extras as $e) {
            if (($e['status'] ?? null) === 'pending') {
                $activeExtra = $e;
                break;
            }
        }
        $payments = Payment::where('request_id', $r->id)
            ->orderByDesc('created_at')->get()
            ->map(fn ($p) => self::payment($p))->all();
        $review = Review::where('request_id', $r->id)->first();

        return [
            'id' => $r->id,
            'customer_id' => $r->customer_id,
            'category_id' => $r->category_id,
            'service' => $r->service,
            'title' => $r->title,
            'description' => $r->description,
            'images' => RequestImages::urls($r->images ?? []),
            'address' => $r->address ?? [],
            'status' => $r->status,
            'technician_id' => $r->technician_id,
            'final_price' => $r->final_price !== null ? (int) $r->final_price : null,
            'timeline' => $r->timeline,
            'progress' => (int) $r->progress,
            'terms_accepted' => (bool) $r->terms_accepted,
            'quote' => $r->quote,
            'paid_amount' => (int) $r->paid_amount,
            'visit' => $r->visit ?? ['status' => 'none'],
            'extra_requests' => $extras,
            'settlement' => $r->settlement,
            'progress_notes' => $r->progress_notes ?? [],
            'cancel_reason' => $r->cancel_reason,
            'created_at' => optional($r->created_at)->toIso8601String(),
            'accepted_at' => optional($r->accepted_at)->toIso8601String(),
            'started_at' => optional($r->started_at)->toIso8601String(),
            'completed_at' => optional($r->completed_at)->toIso8601String(),
            'category' => self::category($r->category),
            'customer' => self::user($r->customer),
            'technician' => $r->technician_id ? self::technician($r->technician) : null,
            'payments' => $payments,
            'review' => $review ? self::review($review) : null,
            'commission' => Money::platformShare($price),
            'technician_net' => Money::technicianShare($price),
            // مبلغی که هنوز پرداخت نشده (مثلاً پس از تایید هزینه‌ی اضافه)
            'amount_due' => max(0, (int) $price - (int) $r->paid_amount),
            'is_paid' => (int) $r->paid_amount >= (int) $price && $price > 0,
            'is_cash' => ($r->settlement['method'] ?? null) === 'cash',
            'active_extra' => $activeExtra,
        ];
    }

    public static function payment(?Payment $p): ?array
    {
        if (! $p) {
            return null;
        }
        return [
            'id' => $p->id,
            'request_id' => $p->request_id,
            'user_id' => $p->user_id,
            'type' => $p->type,
            'amount' => (int) $p->amount,
            'gateway' => $p->gateway,
            'status' => $p->status,
            'ref_code' => $p->ref_code,
            'card_mask' => $p->card_mask,
            'paid_at' => optional($p->paid_at)->toIso8601String(),
            'created_at' => optional($p->created_at)->toIso8601String(),
        ];
    }

    public static function product($p): ?array
    {
        if (! $p) {
            return null;
        }
        $final = $p->discount_price ?? $p->price;
        return [
            'id' => $p->id,
            'name' => $p->name,
            'slug' => $p->slug,
            'category_id' => $p->category_id,
            'price' => (int) $p->price,
            'discount_price' => $p->discount_price !== null ? (int) $p->discount_price : null,
            'stock' => (int) $p->stock,
            'brand' => $p->brand,
            'description' => $p->description,
            'specs' => $p->specs ?? [],
            'images' => $p->images ?? [],
            'is_featured' => (bool) $p->is_featured,
            'is_active' => (bool) $p->is_active,
            'rating' => (float) $p->rating,
            'sold' => (int) $p->sold,
            'created_at' => optional($p->created_at)->toIso8601String(),
            'category' => $p->category ? [
                'id' => $p->category->id, 'name' => $p->category->name,
                'slug' => $p->category->slug, 'icon' => $p->category->icon,
            ] : null,
            'final_price' => (int) $final,
            'discount_percent' => $p->discount_price ? (int) round((($p->price - $p->discount_price) / $p->price) * 100) : 0,
            'in_stock' => $p->stock > 0,
        ];
    }

    public static function ticket(?Ticket $t): ?array
    {
        if (! $t) {
            return null;
        }
        $msgs = $t->messages->map(fn ($m) => [
            'id' => $m->id,
            'ticket_id' => $m->ticket_id,
            'sender_id' => $m->sender_id,
            'sender_role' => $m->sender_role,
            'body' => $m->body,
            'created_at' => optional($m->created_at)->toIso8601String(),
        ])->all();

        return [
            'id' => $t->id,
            'user_id' => $t->user_id,
            'subject' => $t->subject,
            'department' => $t->department,
            'priority' => $t->priority,
            'status' => $t->status,
            'request_id' => $t->request_id,
            'created_at' => optional($t->created_at)->toIso8601String(),
            'updated_at' => optional($t->updated_at)->toIso8601String(),
            'user' => self::user($t->user),
            'messages' => $msgs,
            'messages_count' => count($msgs),
            'last_message' => end($msgs) ?: null,
        ];
    }

    public static function review(?Review $r): ?array
    {
        if (! $r) {
            return null;
        }
        return [
            'id' => $r->id,
            'request_id' => $r->request_id,
            'customer_id' => $r->customer_id,
            'technician_id' => $r->technician_id,
            'rating' => (int) $r->rating,
            'comment' => $r->comment,
            'created_at' => optional($r->created_at)->toIso8601String(),
            'customer' => self::user($r->customer),
        ];
    }

    /** درخواست تسویه‌ی بانکی */
    public static function withdrawal($w): array
    {
        return [
            'id' => $w->id,
            'technician_id' => $w->technician_id,
            'technician_name' => $w->technician?->user?->name,
            'technician_phone' => $w->technician?->user?->phone,
            'amount' => (int) $w->amount,
            'iban' => $w->iban,
            'holder_name' => $w->holder_name,
            'status' => $w->status,
            'reference' => $w->reference,
            'admin_note' => $w->admin_note,
            'processed_at' => optional($w->processed_at)->toIso8601String(),
            'created_at' => optional($w->created_at)->toIso8601String(),
        ];
    }
}
