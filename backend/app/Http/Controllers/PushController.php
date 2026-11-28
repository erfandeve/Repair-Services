<?php

namespace App\Http\Controllers;

use App\Models\PushSubscription;
use App\Support\Notify;
use Illuminate\Http\Request;

/** ثبت/حذف دستگاه برای دریافت نوتیف Web Push */
class PushController extends Controller
{
    public function publicKey()
    {
        return response()->json(['public_key' => config('services.webpush.public_key')]);
    }

    public function subscribe(Request $req)
    {
        $data = $req->validate([
            'endpoint' => 'required|url|max:700',
            'keys.p256dh' => 'required|string',
            'keys.auth' => 'required|string',
        ]);

        // یک endpoint فقط به یک کاربر تعلق دارد (اگر روی همان گوشی با حساب
        // دیگری وارد شود، اشتراک به حساب جدید منتقل می‌شود)
        PushSubscription::updateOrCreate(
            ['endpoint' => $data['endpoint']],
            [
                'user_id' => $req->user()->id,
                'p256dh' => $data['keys']['p256dh'],
                'auth' => $data['keys']['auth'],
                'user_agent' => substr((string) $req->userAgent(), 0, 250),
            ],
        );

        return response()->json(['message' => 'نوتیف این دستگاه فعال شد.']);
    }

    public function unsubscribe(Request $req)
    {
        PushSubscription::where('endpoint', $req->input('endpoint'))
            ->where('user_id', $req->user()->id)->delete();

        return response()->json(['message' => 'نوتیف این دستگاه غیرفعال شد.']);
    }

    public function status(Request $req)
    {
        return response()->json([
            'devices' => PushSubscription::where('user_id', $req->user()->id)->count(),
        ]);
    }

    public function test(Request $req)
    {
        Notify::push($req->user()->id, 'push_test', 'نوتیف آزمایشی تاسیسات‌پرو 🔔',
            'اگر این پیام را روی گوشی می‌بینی، نوتیف‌ها درست کار می‌کنند.', null);

        return response()->json(['message' => 'نوتیف آزمایشی ارسال شد.']);
    }
}
