<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    // احراز هویت کانال‌های خصوصی با همان توکن Sanctum ـه API
    // (مسیر: POST /api/broadcasting/auth)
    ->withBroadcasting(
        __DIR__.'/../routes/channels.php',
        ['prefix' => 'api', 'middleware' => ['api', 'auth:sanctum']],
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'role' => \App\Http\Middleware\EnsureRole::class,
        ]);

        /*
         * در پروداکشن، لاراول پشت nginx اجرا می‌شود و خودِ برنامه روی
         * 127.0.0.1:8010 با http صداست. بدون این، $request->isSecure() غلط
         * برمی‌گردد و لینک‌های ساخته‌شده http:// می‌شوند — یعنی محتوای ناامن
         * روی صفحه‌ی https. پروکسی فقط لوکال است، پس اعتماد به آن امن است.
         */
        $middleware->trustProxies(
            at: explode(',', env('TRUSTED_PROXIES', '127.0.0.1')),
        );
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*'),
        );
    })->create();
