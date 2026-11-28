<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\Review;
use App\Models\Setting;
use App\Models\Technician;
use App\Support\Transform;
use Illuminate\Http\Request;

class CatalogController extends Controller
{
    public function settings()
    {
        return response()->json(Setting::payload());
    }

    public function categories()
    {
        return response()->json(
            Category::where('is_active', true)->get()->map(fn ($c) => Transform::category($c))
        );
    }

    public function productCategories()
    {
        return response()->json(ProductCategory::all());
    }

    public function products(Request $req)
    {
        $q = Product::where('is_active', true);

        if ($needle = $req->input('q')) {
            $q->where(fn ($w) => $w->where('name', 'like', "%$needle%")
                ->orWhere('brand', 'like', "%$needle%")
                ->orWhere('description', 'like', "%$needle%"));
        }
        if ($cid = $req->input('category_id')) {
            $q->where('category_id', $cid);
        }
        if ($req->boolean('in_stock')) {
            $q->where('stock', '>', 0);
        }

        $priceExpr = 'COALESCE(discount_price, price)';
        if ($req->filled('min')) {
            $q->whereRaw("$priceExpr >= ?", [(int) $req->input('min')]);
        }
        if ($req->filled('max')) {
            $q->whereRaw("$priceExpr <= ?", [(int) $req->input('max')]);
        }

        match ($req->input('sort', 'newest')) {
            'cheapest' => $q->orderByRaw("$priceExpr asc"),
            'expensive' => $q->orderByRaw("$priceExpr desc"),
            'popular' => $q->orderByDesc('sold'),
            'rating' => $q->orderByDesc('rating'),
            default => $q->orderByDesc('created_at'),
        };

        $perPage = (int) $req->input('per_page', 9);
        $page = (int) $req->input('page', 1);
        $p = $q->paginate($perPage, ['*'], 'page', $page);

        return response()->json([
            'data' => collect($p->items())->map(fn ($x) => Transform::product($x)),
            'meta' => [
                'current_page' => $p->currentPage(),
                'per_page' => $p->perPage(),
                'total' => $p->total(),
                'last_page' => $p->lastPage(),
            ],
        ]);
    }

    public function product($slug)
    {
        $p = Product::where('slug', $slug)->orWhere('id', $slug)->where('is_active', true)->first();
        if (! $p) {
            abort(404, 'محصول یافت نشد.');
        }
        $related = Product::where('is_active', true)
            ->where('category_id', $p->category_id)
            ->where('id', '!=', $p->id)->limit(4)->get()
            ->map(fn ($x) => Transform::product($x));

        return response()->json(Transform::product($p) + ['related' => $related]);
    }

    public function featured()
    {
        return response()->json(
            Product::where('is_active', true)->where('is_featured', true)->get()
                ->map(fn ($x) => Transform::product($x))
        );
    }

    public function topTechnicians(Request $req)
    {
        $limit = (int) $req->input('limit', 4);
        return response()->json(
            Technician::where('verification_status', 'approved')
                ->orderByDesc('rating')->orderByDesc('jobs_done')->limit($limit)->get()
                ->map(fn ($t) => Transform::technician($t))
        );
    }

    public function latestReviews(Request $req)
    {
        $limit = (int) $req->input('limit', 6);
        return response()->json(
            Review::orderByDesc('created_at')->limit($limit)->get()->map(function ($r) {
                $res = Transform::review($r);
                $res['technician'] = Transform::technician($r->technician);
                return $res;
            })
        );
    }

    public function contact(Request $req)
    {
        $req->validate([
            'name' => 'required|string|min:3',
            'phone' => 'required',
            'subject' => 'required|string|min:3',
            'message' => 'required|string|min:10',
        ]);
        // در تولید: ذخیره در جدول contact_messages + ارسال ایمیل به پشتیبانی.
        return response()->json(['message' => 'پیام شما ثبت شد. کارشناسان ما به‌زودی تماس می‌گیرند.']);
    }
}
