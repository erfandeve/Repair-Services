<?php

namespace App\Http\Controllers;

use App\Support\RequestImages;

/**
 * تحویل تصویر یک درخواست.
 *
 * مسیر با امضای موقت (middleware `signed`) محافظت می‌شود: لینک را فقط خود
 * سرور داخل پاسخِ همان درخواست تولید می‌کند، پس کسی که اجازه‌ی دیدن درخواست
 * را ندارد لینکی هم به‌دستش نمی‌رسد. مزیتش این است که تگ <img> بدون هدر
 * Authorization کار می‌کند و تصویر از پاسخ JSON بیرون می‌ماند.
 */
class RequestImageController extends Controller
{
    public function show(int $request, string $name)
    {
        $path = RequestImages::diskPath($request, $name);
        abort_if(! $path, 404);

        return response()->file($path, [
            'Content-Type' => RequestImages::mimeOf($name),
            // لینک امضاشده عمر محدودی دارد، پس کش خصوصیِ بلند بی‌خطر است
            'Cache-Control' => 'private, max-age=86400',
        ]);
    }
}
