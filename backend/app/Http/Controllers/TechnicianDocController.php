<?php

namespace App\Http\Controllers;

use App\Support\TechnicianDocs;

/**
 * تحویل مدرک یک متخصص.
 *
 * مثل تصویر درخواست‌ها با امضای موقت محافظت می‌شود: لینک را فقط پاسخِ همان
 * پرونده تولید می‌کند، پس به دست کسی که اجازه‌ی دیدن پرونده را ندارد نمی‌رسد،
 * و تگ <img> هم بدون هدر Authorization می‌تواند بازش کند.
 */
class TechnicianDocController extends Controller
{
    public function show(int $technician, string $name)
    {
        $path = TechnicianDocs::diskPath($technician, $name);
        abort_if(! $path, 404);

        return response()->file($path, [
            'Content-Type' => TechnicianDocs::mimeOf($name),
            'Cache-Control' => 'private, max-age=86400',
        ]);
    }
}
