<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\ServiceRequest;
use App\Models\Setting;
use App\Models\Technician;
use App\Models\Ticket;
use App\Models\User;
use App\Models\Violation;
use App\Models\Withdrawal;
use App\Support\Money;
use App\Support\Notify;
use App\Support\Transform;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AdminController extends Controller
{
    /* ------------------------------------------------------------ داشبورد */

    public function dashboard()
    {
        $reqs = ServiceRequest::all();
        $done = $reqs->where('status', 'completed');

        $revenue = $done->sum(fn ($r) => (int) ($r->final_price ?? 0));
        $commission = $done->sum(fn ($r) => Money::platformShare($r->final_price ?? 0));

        $months = [];
        for ($i = 5; $i >= 0; $i--) {
            $date = now()->copy()->subMonths($i);
            $key = $date->format('Y-n');
            $inMonth = fn ($d) => $d && $d->format('Y-n') === $key;
            $months[] = [
                'month' => $this->faMonth($date),
                'requests' => $reqs->filter(fn ($r) => $inMonth($r->created_at))->count(),
                'completed' => $done->filter(fn ($r) => $inMonth($r->completed_at))->count(),
                'revenue' => $done->filter(fn ($r) => $inMonth($r->completed_at))->sum(fn ($r) => (int) ($r->final_price ?? 0)),
            ];
        }

        $statuses = ['pending', 'accepted', 'paid', 'in_progress', 'completed', 'cancelled'];

        return response()->json([
            'customers' => User::where('role', 'customer')->count(),
            'technicians' => User::where('role', 'technician')->count(),
            'pending_technicians' => Technician::where('verification_status', 'pending')->count(),
            'requests_total' => $reqs->count(),
            'requests_pending' => $reqs->where('status', 'pending')->count(),
            'requests_active' => $reqs->whereIn('status', ['accepted', 'paid', 'in_progress'])->count(),
            'requests_completed' => $done->count(),
            'revenue' => $revenue,
            'commission' => $commission,
            'open_tickets' => Ticket::where('status', '!=', 'closed')->count(),
            'open_violations' => Violation::where('status', 'open')->count(),
            'products' => Product::count(),
            'chart_months' => $months,
            'chart_status' => collect($statuses)->map(fn ($s) => ['status' => $s, 'count' => $reqs->where('status', $s)->count()]),
            'chart_categories' => Category::all()->map(fn ($c) => [
                'name' => $c->name, 'color' => $c->color,
                'count' => $reqs->where('category_id', $c->id)->count(),
            ]),
            'recent_requests' => $reqs->sortByDesc('created_at')->take(5)->values()->map(fn ($r) => Transform::requestSummary($r)),
        ]);
    }

    private function faMonth($date): string
    {
        $fmt = new \IntlDateFormatter('fa_IR@calendar=persian', \IntlDateFormatter::NONE, \IntlDateFormatter::NONE,
            null, \IntlDateFormatter::TRADITIONAL, 'MMMM');
        return $fmt->format($date) ?: $date->format('M');
    }

    /* ------------------------------------------------------------ کاربران */

    public function users(Request $req)
    {
        $q = User::query()->orderByDesc('created_at');
        if (($r = $req->input('role')) && $r !== 'all') {
            $q->where('role', $r);
        }
        if (($s = $req->input('status')) && $s !== 'all') {
            $q->where('status', $s);
        }
        if ($needle = $req->input('q')) {
            $q->where(fn ($w) => $w->where('name', 'like', "%$needle%")
                ->orWhere('phone', 'like', "%$needle%")
                ->orWhere('email', 'like', "%$needle%"));
        }

        return response()->json($q->get()->map(function ($u) {
            $data = Transform::user($u);
            if ($u->role === 'technician') {
                $data['technician'] = Transform::technicianSummary($u->technician);
            }
            if ($u->role === 'customer') {
                $data['requests_count'] = ServiceRequest::where('customer_id', $u->id)->count();
            }
            return $data;
        }));
    }

    public function setUserStatus(Request $req, $id)
    {
        $u = User::findOrFail($id);
        abort_if($u->role === 'admin', 403, 'حساب مدیر قابل تغییر نیست.');
        $status = $req->input('status');
        $u->update(['status' => $status]);
        Notify::push($u->id, 'account_status',
            $status === 'suspended' ? 'حساب شما تعلیق شد' : 'حساب شما فعال شد',
            $status === 'suspended' ? 'برای پیگیری با پشتیبانی تماس بگیرید.' : 'اکنون می‌توانید از خدمات پلتفرم استفاده کنید.');
        return response()->json(Transform::user($u->fresh()));
    }

    public function deleteUser($id)
    {
        $u = User::findOrFail($id);
        abort_if($u->role === 'admin', 403, 'حساب مدیر قابل حذف نیست.');
        $u->delete();
        return response()->json(['message' => 'کاربر حذف شد.']);
    }

    /* -------------------------------------------------- تایید متخصصان */

    public function technicians(Request $req)
    {
        $q = Technician::query();
        if (($s = $req->input('verification_status')) && $s !== 'all') {
            $q->where('verification_status', $s);
        }
        $rows = $q->get()->map(fn ($t) => Transform::technicianSummary($t));
        if ($needle = $req->input('q')) {
            $rows = $rows->filter(fn ($t) => str_contains($t['name'] ?? '', $needle) || str_contains($t['phone'] ?? '', $needle));
        }
        return response()->json($rows->values());
    }

    /** جزئیات کامل یک متخصص — شامل مدارک (که در لیست حذف شده‌اند) */
    public function technicianDetail($id)
    {
        $t = Technician::with('user')->findOrFail($id);

        return response()->json(Transform::technician($t, true));
    }

    public function setVerification(Request $req, $id)
    {
        $t = Technician::findOrFail($id);
        $status = $req->input('status');
        $note = $req->input('note', '');

        $t->update(['verification_status' => $status, 'verification_note' => $note]);
        // تایید مدارک ⇒ فعال‌سازی حساب متخصص
        if ($u = $t->user) {
            $u->update(['status' => match ($status) {
                'approved' => 'active',
                'rejected' => 'suspended',
                default => 'pending',
            }]);
        }

        Notify::push($t->user_id, 'verification',
            $status === 'approved' ? 'مدارک شما تایید شد' : 'مدارک شما تایید نشد',
            $status === 'approved'
                ? 'حساب شما فعال شد. اکنون می‌توانید درخواست‌های اطراف خود را ببینید.'
                : ($note ?: 'لطفاً مدارک معتبر بارگذاری کنید.'),
            '/tech/profile');

        return response()->json(Transform::technician($t->fresh(), true));
    }

    /* --------------------------------------------------- دسته‌بندی خدمات */

    public function categories()
    {
        return response()->json(Category::all()->map(fn ($c) => Transform::category($c) + [
            'requests_count' => ServiceRequest::where('category_id', $c->id)->count(),
            'technicians_count' => Technician::all()->filter(fn ($t) => in_array($c->id, $t->category_ids ?? []))->count(),
        ]));
    }

    public function saveCategory(Request $req)
    {
        $payload = [
            'name' => $req->input('name'),
            'description' => $req->input('description'),
            'icon' => $req->input('icon', 'wrench'),
            'color' => $req->input('color', '#22e1ff'),
            'base_price' => (int) $req->input('base_price', 0),
            'services' => $req->input('services', []),
            'is_active' => $req->boolean('is_active', true),
        ];
        if ($id = $req->input('id')) {
            $c = Category::findOrFail($id);
            $c->update($payload);
        } else {
            $payload['slug'] = Str::slug($req->input('slug') ?: ($req->input('name').'-'.random_int(100, 999)), '-', null) ?: 'cat-'.random_int(1000, 9999);
            $c = Category::create($payload);
        }
        return response()->json(Transform::category($c->fresh()));
    }

    public function deleteCategory($id)
    {
        abort_if(ServiceRequest::where('category_id', $id)->exists(), 422,
            'این دسته‌بندی در درخواست‌های ثبت‌شده استفاده شده و قابل حذف نیست. می‌توانید آن را غیرفعال کنید.');
        Category::findOrFail($id)->delete();
        return response()->json(['message' => 'دسته‌بندی حذف شد.']);
    }

    /* --------------------------------------------------------- پروژه‌ها */

    public function requests(Request $req)
    {
        $q = ServiceRequest::query()->orderByDesc('id');
        if (($s = $req->input('status')) && $s !== 'all') {
            $q->where('status', $s);
        }
        if (($c = $req->input('category_id')) && $c !== 'all') {
            $q->where('category_id', $c);
        }
        if (($t = $req->input('technician_id')) && $t !== 'all') {
            $q->where('technician_id', $t);
        }
        $rows = $q->get();
        if (($city = $req->input('city')) && $city !== 'all') {
            $rows = $rows->filter(fn ($r) => ($r->address['city'] ?? null) === $city);
        }
        if ($needle = $req->input('q')) {
            $rows = $rows->filter(fn ($r) => str_contains($r->title, $needle) || str_contains((string) $r->id, $needle));
        }
        return response()->json($rows->values()->map(fn ($r) => Transform::requestSummary($r)));
    }

    /* ---------------------------------------------------------- محصولات */

    public function products(Request $req)
    {
        $q = Product::query()->orderByDesc('created_at');
        if (($c = $req->input('category_id')) && $c !== 'all') {
            $q->where('category_id', $c);
        }
        if ($needle = $req->input('q')) {
            $q->where('name', 'like', "%$needle%");
        }
        return response()->json($q->get()->map(fn ($p) => Transform::product($p)));
    }

    public function saveProduct(Request $req)
    {
        $price = (int) $req->input('price', 0);
        $disc = $req->input('discount_price') ? (int) $req->input('discount_price') : null;
        if ($disc && $disc >= $price) {
            return response()->json(['message' => 'قیمت با تخفیف باید کمتر از قیمت اصلی باشد.',
                'errors' => ['discount_price' => ['قیمت با تخفیف باید کمتر از قیمت اصلی باشد.']]], 422);
        }
        $payload = [
            'name' => $req->input('name'),
            'category_id' => (int) $req->input('category_id'),
            'price' => $price,
            'discount_price' => $disc,
            'stock' => (int) $req->input('stock', 0),
            'brand' => $req->input('brand'),
            'description' => $req->input('description'),
            'images' => $req->input('images', []),
            'is_featured' => $req->boolean('is_featured'),
        ];
        if ($id = $req->input('id')) {
            $p = Product::findOrFail($id);
            $p->update($payload);
        } else {
            $payload['slug'] = 'product-'.time().'-'.random_int(100, 999);
            $payload['specs'] = [];
            $payload['is_active'] = true;
            $p = Product::create($payload);
        }
        return response()->json(Transform::product($p->fresh()));
    }

    public function deleteProduct($id)
    {
        Product::findOrFail($id)->delete();
        return response()->json(['message' => 'محصول حذف شد.']);
    }

    public function productCategories()
    {
        return response()->json(ProductCategory::all()->map(fn ($c) => [
            'id' => $c->id, 'name' => $c->name, 'slug' => $c->slug, 'icon' => $c->icon,
            'products_count' => Product::where('category_id', $c->id)->count(),
        ]));
    }

    /* ------------------------------------------------------ گزارش تخلف */

    public function violations(Request $req)
    {
        $q = Violation::query()->orderByDesc('created_at');
        if (($s = $req->input('status')) && $s !== 'all') {
            $q->where('status', $s);
        }
        return response()->json($q->get()->map(fn ($v) => [
            'id' => $v->id,
            'request_id' => $v->request_id,
            'type' => $v->type,
            'description' => $v->description,
            'status' => $v->status,
            'resolution' => $v->resolution,
            'resolution_note' => $v->resolution_note,
            'created_at' => optional($v->created_at)->toIso8601String(),
            'request' => $v->request ? ['id' => $v->request->id, 'title' => $v->request->title] : null,
            'customer' => Transform::user($v->customer),
            'technician' => Transform::technician($v->technician, true),
        ]));
    }

    public function resolveViolation(Request $req, $id)
    {
        $v = Violation::findOrFail($id);
        $action = $req->input('action');
        $v->update([
            'status' => 'resolved',
            'resolution' => $action,
            'resolution_note' => $req->input('note', ''),
            'resolved_at' => now(),
        ]);
        if ($action === 'suspend' && $v->technician && $v->technician->user) {
            $v->technician->user->update(['status' => 'suspended']);
            Notify::push($v->technician->user_id, 'account_status', 'حساب شما تعلیق شد',
                'به دلیل گزارش تخلف، حساب شما تعلیق شد. برای پیگیری با پشتیبانی تماس بگیرید.');
        }
        return response()->json(['message' => 'گزارش رسیدگی شد.']);
    }

    /* ---------------------------------------------------------- تنظیمات */

    public function updateSettings(Request $req)
    {
        $s = Setting::firstOrCreate([], ['payload' => []]);
        $s->update(['payload' => array_merge($s->payload ?? [], $req->all())]);
        return response()->json($s->fresh()->payload);
    }

    public function saveHeroSlide(Request $req)
    {
        $s = Setting::firstOrCreate([], ['payload' => []]);
        $payload = $s->payload;
        $slides = $payload['hero_slides'] ?? [];
        $slide = $req->only(['title', 'subtitle', 'badge', 'cta', 'image']);

        if ($id = $req->input('id')) {
            foreach ($slides as &$sl) {
                if ((int) $sl['id'] === (int) $id) {
                    $sl = array_merge($sl, array_filter($slide, fn ($v) => $v !== null));
                    break;
                }
            }
            unset($sl);
        } else {
            $slide['id'] = collect($slides)->max('id') + 1;
            $slides[] = $slide;
        }
        $payload['hero_slides'] = array_values($slides);
        $s->update(['payload' => $payload]);

        return response()->json($s->fresh()->payload['hero_slides']);
    }

    public function deleteHeroSlide($id)
    {
        $s = Setting::firstOrFail();
        $payload = $s->payload;
        $payload['hero_slides'] = array_values(array_filter($payload['hero_slides'] ?? [], fn ($sl) => (int) $sl['id'] !== (int) $id));
        $s->update(['payload' => $payload]);
        return response()->json($s->fresh()->payload['hero_slides']);
    }

    /* ─────────────────── تسویه‌ی بانکی استادکاران ─────────────────── */

    public function withdrawals(Request $req)
    {
        $q = Withdrawal::with('technician.user')->latest();
        if ($s = $req->query('status')) {
            $q->where('status', $s);
        }
        return response()->json($q->get()->map(fn ($w) => Transform::withdrawal($w)));
    }

    /**
     * تعیین تکلیف درخواست تسویه.
     * رد کردن ⇒ مبلغ رزروشده به موجودی استادکار برمی‌گردد.
     */
    public function resolveWithdrawal(Request $req, Withdrawal $withdrawal)
    {
        abort_if($withdrawal->status !== 'pending', 422, 'این درخواست قبلاً بررسی شده است.');

        $data = $req->validate([
            'action' => ['required', 'in:paid,rejected'],
            'reference' => ['nullable', 'string', 'max:120'],
            'admin_note' => ['nullable', 'string', 'max:500'],
        ]);

        DB::transaction(function () use ($withdrawal, $data) {
            if ($data['action'] === 'rejected') {
                Technician::where('id', $withdrawal->technician_id)
                    ->lockForUpdate()->first()
                    ->increment('balance', (int) $withdrawal->amount);
            }
            $withdrawal->update([
                'status' => $data['action'],
                'reference' => $data['reference'] ?? null,
                'admin_note' => $data['admin_note'] ?? null,
                'processed_at' => now(),
            ]);
        });

        $uid = $withdrawal->technician->user_id;
        if ($data['action'] === 'paid') {
            Notify::push($uid, 'withdrawal_paid', 'تسویه انجام شد',
                'مبلغ ' . number_format((int) $withdrawal->amount) . ' تومان به حساب تو واریز شد.', '/tech/wallet');
        } else {
            Notify::push($uid, 'withdrawal_rejected', 'درخواست تسویه رد شد',
                ($data['admin_note'] ?? 'درخواست تسویه‌ی تو رد شد.') . ' مبلغ به موجودی‌ات بازگشت.', '/tech/wallet');
        }

        return response()->json(Transform::withdrawal($withdrawal->fresh('technician.user')));
    }
}
