<?php

namespace App\Http\Controllers;

use App\Models\Review;
use App\Models\ServiceRequest;
use App\Support\Notify;
use App\Support\Transform;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    public function store(Request $req, $requestId)
    {
        $r = ServiceRequest::findOrFail($requestId);
        abort_if($r->customer_id !== $req->user()->id, 403, 'این درخواست متعلق به شما نیست.');
        abort_if($r->status !== 'completed', 422, 'فقط پس از تکمیل کار می‌توانید امتیاز ثبت کنید.');
        abort_if(Review::where('request_id', $r->id)->exists(), 422, 'برای این درخواست قبلاً نظر ثبت کرده‌اید.');

        $data = $req->validate(['rating' => 'required|integer|min:1|max:5', 'comment' => 'nullable|string']);

        $review = Review::create([
            'request_id' => $r->id,
            'customer_id' => $req->user()->id,
            'technician_id' => $r->technician_id,
            'rating' => $data['rating'],
            'comment' => $data['comment'] ?? '',
        ]);

        // بازمحاسبه‌ی میانگین امتیاز متخصص
        if ($t = $r->technician) {
            $all = Review::where('technician_id', $t->id)->get();
            $t->update([
                'reviews_count' => $all->count(),
                'rating' => round($all->avg('rating'), 1),
            ]);
            Notify::push($t->user_id, 'new_review', 'نظر جدید از مشتری', "{$data['rating']} ستاره برای «{$r->title}»", '/tech/reviews');
        }

        return response()->json(Transform::review($review));
    }

    public function technicianReviews($technicianId)
    {
        return response()->json(
            Review::where('technician_id', $technicianId)->orderByDesc('created_at')->get()
                ->map(fn ($r) => Transform::review($r))
        );
    }
}
