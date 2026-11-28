<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AdminFinanceController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\PushController;
use App\Http\Controllers\RequestController;
use App\Http\Controllers\RequestImageController;
use App\Http\Controllers\TechnicianDocController;
use App\Http\Controllers\ReviewController;
use App\Http\Controllers\TechnicianController;
use App\Http\Controllers\TicketController;
use Illuminate\Support\Facades\Route;

/* ─────────────────────────── عمومی (بدون احراز هویت) ─────────────────────── */

Route::post('auth/register', [AuthController::class, 'register']);
Route::post('auth/login', [AuthController::class, 'login']);
Route::get('payments/zibal/callback', [PaymentController::class, 'zibalCallback']);

/*
 * تصویر درخواست — بدون توکن ولی با امضای موقت، چون <img src> هدر
 * Authorization نمی‌فرستد. لینک را فقط پاسخِ همان درخواست تولید می‌کند.
 */
Route::get('request-images/{request}/{name}', [RequestImageController::class, 'show'])
    ->middleware('signed')->name('request.image');

// مدارک متخصص — همان الگوی امضای موقت
Route::get('technician-docs/{technician}/{name}', [TechnicianDocController::class, 'show'])
    ->middleware('signed')->name('technician.doc');
Route::post('auth/otp/request', [AuthController::class, 'requestOtp']);
Route::post('auth/otp/verify', [AuthController::class, 'verifyOtp']);
Route::post('auth/forgot-password', [AuthController::class, 'forgotPassword']);
Route::post('auth/reset-password', [AuthController::class, 'resetPassword']);

Route::get('settings', [CatalogController::class, 'settings']);
Route::get('categories', [CatalogController::class, 'categories']);
Route::get('product-categories', [CatalogController::class, 'productCategories']);
Route::get('products', [CatalogController::class, 'products']);
Route::get('products/{slug}', [CatalogController::class, 'product']);
Route::get('featured-products', [CatalogController::class, 'featured']);
Route::get('top-technicians', [CatalogController::class, 'topTechnicians']);
Route::get('latest-reviews', [CatalogController::class, 'latestReviews']);
Route::get('technicians/{id}/reviews', [ReviewController::class, 'technicianReviews']);
Route::post('contact', [CatalogController::class, 'contact']);
Route::get('push/public-key', [PushController::class, 'publicKey']);

/* ─────────────────────────── نیازمند احراز هویت ─────────────────────────── */

Route::middleware('auth:sanctum')->group(function () {
    Route::get('auth/me', [AuthController::class, 'me']);
    Route::post('auth/logout', [AuthController::class, 'logout']);
    Route::put('auth/profile', [AuthController::class, 'updateProfile']);
    Route::put('auth/password', [AuthController::class, 'changePassword']);
    Route::post('auth/addresses', [AuthController::class, 'addAddress']);
    Route::put('auth/addresses/{id}', [AuthController::class, 'updateAddress']);
    Route::delete('auth/addresses/{id}', [AuthController::class, 'deleteAddress']);

    Route::get('notifications', [NotificationController::class, 'index']);
    Route::post('notifications/{id}/read', [NotificationController::class, 'markRead']);
    Route::post('notifications/read-all', [NotificationController::class, 'markAllRead']);

    Route::get('push/status', [PushController::class, 'status']);
    Route::post('push/subscribe', [PushController::class, 'subscribe']);
    Route::post('push/unsubscribe', [PushController::class, 'unsubscribe']);
    Route::post('push/test', [PushController::class, 'test']);

    Route::get('tickets', [TicketController::class, 'index']);
    Route::post('tickets', [TicketController::class, 'store']);
    Route::get('tickets/{id}', [TicketController::class, 'show']);
    Route::post('tickets/{id}/messages', [TicketController::class, 'reply']);
    Route::post('tickets/{id}/close', [TicketController::class, 'close']);

    Route::get('requests/{id}', [RequestController::class, 'show']);
    Route::get('payments/{id}', [PaymentController::class, 'show']);
    Route::post('payments/{id}/verify', [PaymentController::class, 'verify']);
    Route::get('my-payments', [PaymentController::class, 'listUser']);

    /* ───────────────────────────── مشتری ───────────────────────────── */
    Route::middleware('role:customer')->group(function () {
        Route::post('requests/{id}/quote/approve', [RequestController::class, 'approveQuote']);
        Route::post('requests/{id}/quote/reject', [RequestController::class, 'rejectQuote']);
        Route::get('requests', [RequestController::class, 'listCustomer']);
        Route::post('requests', [RequestController::class, 'create']);
        Route::post('requests/{id}/cancel', [RequestController::class, 'cancel']);
        Route::post('requests/{id}/accept-terms', [RequestController::class, 'acceptTerms']);
        Route::post('requests/{id}/visit-response', [RequestController::class, 'respondVisit']);
        Route::post('requests/{id}/extra-response', [RequestController::class, 'respondExtra']);
        Route::post('requests/{id}/violation', [RequestController::class, 'reportViolation']);
        Route::post('requests/{id}/settle-cash', [RequestController::class, 'settleCash']);
        Route::post('requests/{id}/review', [ReviewController::class, 'store']);
        Route::post('payments/pay', [PaymentController::class, 'initiatePayment']);
    });

    /* ───────────────────────────── متخصص ───────────────────────────── */
    Route::middleware('role:technician')->prefix('technician')->group(function () {
        Route::get('profile', [TechnicianController::class, 'profile']);
        Route::put('profile', [TechnicianController::class, 'updateProfile']);
        Route::get('earnings', [TechnicianController::class, 'earnings']);
        Route::post('availability', [TechnicianController::class, 'toggleAvailability']);
        Route::get('available-requests', [RequestController::class, 'available']);
        Route::get('jobs', [RequestController::class, 'technicianJobs']);
        Route::post('requests/{id}/accept', [RequestController::class, 'accept']);
        Route::post('requests/{id}/visit', [RequestController::class, 'requestVisit']);
        Route::post('requests/{id}/quote', [RequestController::class, 'submitQuote']);
        Route::post('requests/{id}/extra', [RequestController::class, 'requestExtra']);
        Route::post('requests/{id}/start', [RequestController::class, 'start']);
        Route::post('requests/{id}/progress', [RequestController::class, 'progress']);
        Route::post('requests/{id}/finish', [RequestController::class, 'finish']);
        Route::post('requests/{id}/confirm-cash', [RequestController::class, 'confirmCash']);
        Route::post('commission-payment', [PaymentController::class, 'initiateCommission']);
        Route::get('withdrawals', [TechnicianController::class, 'withdrawals']);
        Route::post('withdrawals', [TechnicianController::class, 'requestWithdrawal']);
    });

    /* ───────────────────────────── ادمین ───────────────────────────── */
    Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::get('dashboard', [AdminController::class, 'dashboard']);

        // گزارش مالی: ریز پروژه‌ها، کمیسیون هر استادکار و دفترِ تک‌تکشان
        Route::get('finance', [AdminFinanceController::class, 'overview']);
        Route::get('technicians/{technician}/ledger', [AdminFinanceController::class, 'ledger']);

        Route::get('withdrawals', [AdminController::class, 'withdrawals']);
        Route::post('withdrawals/{withdrawal}/resolve', [AdminController::class, 'resolveWithdrawal']);
        Route::get('users', [AdminController::class, 'users']);
        Route::post('users/{id}/status', [AdminController::class, 'setUserStatus']);
        Route::delete('users/{id}', [AdminController::class, 'deleteUser']);
        Route::get('technicians', [AdminController::class, 'technicians']);
        Route::get('technicians/{id}', [AdminController::class, 'technicianDetail']);
        Route::post('technicians/{id}/verification', [AdminController::class, 'setVerification']);
        Route::get('categories', [AdminController::class, 'categories']);
        Route::post('categories', [AdminController::class, 'saveCategory']);
        Route::delete('categories/{id}', [AdminController::class, 'deleteCategory']);
        Route::get('requests', [AdminController::class, 'requests']);
        Route::get('products', [AdminController::class, 'products']);
        Route::post('products', [AdminController::class, 'saveProduct']);
        Route::delete('products/{id}', [AdminController::class, 'deleteProduct']);
        Route::get('product-categories', [AdminController::class, 'productCategories']);
        Route::get('violations', [AdminController::class, 'violations']);
        Route::post('violations/{id}/resolve', [AdminController::class, 'resolveViolation']);
        Route::get('tickets', [TicketController::class, 'all']);
        Route::put('settings', [AdminController::class, 'updateSettings']);
        Route::post('settings/hero-slides', [AdminController::class, 'saveHeroSlide']);
        Route::delete('settings/hero-slides/{id}', [AdminController::class, 'deleteHeroSlide']);
    });
});
