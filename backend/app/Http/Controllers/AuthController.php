<?php

namespace App\Http\Controllers;

use App\Models\Otp;
use App\Models\Technician;
use App\Models\User;
use App\Support\Digits;
use App\Support\NationalCode;
use App\Support\Notify;
use App\Support\Sms;
use App\Support\Placeholder;
use App\Support\TechnicianDocs;
use App\Support\Transform;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    private function normalizePhone(?string $p): string
    {
        $map = ['۰' => '0', '۱' => '1', '۲' => '2', '۳' => '3', '۴' => '4', '۵' => '5', '۶' => '6', '۷' => '7', '۸' => '8', '۹' => '9',
                '٠' => '0', '١' => '1', '٢' => '2', '٣' => '3', '٤' => '4', '٥' => '5', '٦' => '6', '٧' => '7', '٨' => '8', '٩' => '9'];
        return strtr(trim($p ?? ''), $map);
    }

    private function issue(User $user): array
    {
        $token = $user->createToken('spa')->plainTextToken;
        return ['token' => $token, 'user' => Transform::user($user->fresh('addresses'), true)];
    }

    public function register(Request $req)
    {
        $phone = $this->normalizePhone($req->input('phone'));
        $isTech = $req->input('role') === 'technician';

        $req->merge([
            'phone' => $phone,
            'national_code' => Digits::toEnglish($req->input('national_code')),
        ]);

        /*
         * متخصص علاوه بر مشخصات پایه باید کد ملی و پنج مدرک هویتی بدهد.
         * مشتری هیچ‌کدام را لازم ندارد، پس قواعد فقط برای متخصص اضافه می‌شوند.
         */
        $techRules = $isTech ? [
            'national_code' => ['required', 'digits:10', function ($attr, $value, $fail) {
                if (! NationalCode::isValid($value)) {
                    $fail('کد ملی معتبر نیست.');
                }
            }],
            'documents' => ['required', 'array'],
        ] : [];

        $data = $req->validate([
            'name' => 'required|string|min:3',
            'phone' => 'required|regex:/^09\d{9}$/|unique:users,phone',
            'email' => 'nullable|email|unique:users,email',
            'password' => 'required|string|min:6',
            'code' => 'required|string',
            ...$techRules,
        ], [
            'code.required' => 'ابتدا شماره‌ی موبایل خود را با کد پیامکی تایید کنید.',
            'password.min' => 'رمز عبور باید حداقل ۶ کاراکتر باشد.',
            'name.min' => 'نام را کامل وارد کنید.',
            'phone.unique' => 'این شماره موبایل قبلاً ثبت شده است.',
            'phone.regex' => 'شماره موبایل معتبر نیست.',
            'email.unique' => 'این ایمیل قبلاً ثبت شده است.',
            'national_code.required' => 'کد ملی را وارد کنید.',
            'national_code.digits' => 'کد ملی باید ۱۰ رقم باشد.',
            'documents.required' => 'بارگذاری مدارک الزامی است.',
        ], ['phone' => 'شماره موبایل', 'email' => 'ایمیل', 'code' => 'کد تایید', 'national_code' => 'کد ملی']);

        // همه‌ی پنج مدرک باید باشد، وگرنه پرونده ناقص وارد صف تایید می‌شود
        if ($isTech) {
            $missing = TechnicianDocs::missing($req->input('documents', []));
            if ($missing) {
                throw ValidationException::withMessages([
                    'documents' => 'این مدارک بارگذاری نشده‌اند: '.implode('، ', $missing),
                ]);
            }
        }

        // شماره باید با کد پیامکی تایید شده باشد؛ وگرنه هر کسی با شماره‌ی دیگران ثبت‌نام می‌کند
        $this->consumeOtp($phone, $data['code']);

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'] ?? null,
            'phone' => $phone,
            'password' => $data['password'],
            'role' => $isTech ? 'technician' : 'customer',
            'status' => $isTech ? 'pending' : 'active',
            'avatar' => Placeholder::avatar($data['name']),
        ]);

        if ($isTech) {
            $t = Technician::create([
                'user_id' => $user->id,
                'national_code' => $data['national_code'],
                'category_ids' => array_map('intval', $req->input('category_ids', [])),
                'experience_years' => (int) $req->input('experience_years', 0),
                'bio' => $req->input('bio', ''),
                'provinces' => $req->input('provinces', []),
                'cities' => $req->input('cities', []),
                'documents' => [],
                'verification_status' => 'pending',
            ]);

            // مدارک بعد از ساخت ردیف ذخیره می‌شوند، چون نام پوشه شناسه‌ی اوست
            $t->update(['documents' => TechnicianDocs::store($t->id, $req->input('documents', []))]);
            Notify::push(1, 'technician_registered', 'متخصص جدید در انتظار تایید',
                "{$user->name} ثبت‌نام کرد و منتظر تایید مدارک است.", '/admin/technicians');
        }

        return response()->json($this->issue($user));
    }

    /**
     * بررسی و مصرف کد تایید.
     *
     * کد پس از استفاده حذف می‌شود تا یک کد دو بار به‌کار نرود.
     */
    private function consumeOtp(string $phone, string $code): void
    {
        $code = $this->normalizePhone($code);
        $otp = Otp::where('phone', $phone)->where('is_reset', false)->latest()->first();

        if (! $otp) {
            throw ValidationException::withMessages(['code' => 'ابتدا کد تایید را درخواست کنید.']);
        }
        if (now()->gt($otp->expires_at)) {
            throw ValidationException::withMessages(['code' => 'کد تایید منقضی شده است. دوباره درخواست دهید.']);
        }
        if ($otp->code !== $code) {
            throw ValidationException::withMessages(['code' => 'کد واردشده صحیح نیست.']);
        }

        $otp->delete();
    }

    public function login(Request $req)
    {
        $identifier = $this->normalizePhone($req->input('identifier'));
        $role = $req->input('role');
        $user = User::where('phone', $identifier)->orWhere('email', $req->input('identifier'))->first();

        if (! $user || ! Hash::check($req->input('password', ''), $user->password ?? '')) {
            throw ValidationException::withMessages(['identifier' => 'شماره موبایل/ایمیل یا رمز عبور اشتباه است.'])->status(401);
        }
        if ($role === 'admin' && $user->role !== 'admin') {
            abort(403, 'شما دسترسی به پنل مدیریت ندارید.');
        }
        if ($role !== 'admin' && $user->role === 'admin') {
            abort(403, 'حساب مدیریت باید از مسیر ورود ادمین وارد شود.');
        }
        if ($user->status === 'suspended') {
            abort(403, 'حساب کاربری شما توسط مدیر تعلیق شده است.');
        }

        return response()->json($this->issue($user));
    }

    public function requestOtp(Request $req)
    {
        $phone = $this->normalizePhone($req->input('phone'));
        if (! preg_match('/^09\d{9}$/', $phone)) {
            throw ValidationException::withMessages(['phone' => 'شماره موبایل معتبر نیست.']);
        }
        // جلوگیری از ارسال پیاپی: حداکثر یک کد در هر ۶۰ ثانیه
        $recent = Otp::where('phone', $phone)->where('is_reset', $req->boolean('reset'))
            ->where('created_at', '>', now()->subSeconds(60))->latest()->first();
        if ($recent) {
            $wait = max(1, 60 - (int) $recent->created_at->diffInSeconds(now()));
            throw ValidationException::withMessages([
                'phone' => "برای دریافت کد تازه {$wait} ثانیه صبر کنید.",
            ])->status(429);
        }

        $code = (string) random_int(10000, 99999);
        Otp::where('phone', $phone)->delete();
        Otp::create(['phone' => $phone, 'code' => $code, 'is_reset' => false, 'expires_at' => now()->addSeconds(120)]);
        $exists = User::where('phone', $phone)->exists();

        $payload = ['sent' => true, 'is_new_user' => ! $exists, 'expires_in' => 120];

        if (Sms::enabled()) {
            $res = Sms::sendOtp($phone, $code);
            if (! $res['ok']) {
                throw ValidationException::withMessages(['phone' => $res['error']])->status(502);
            }
        } else {
            // محیط توسعه: پنل پیامک تنظیم نشده، کد را برمی‌گردانیم تا جریان کار قابل تست بماند
            $payload['dev_code'] = $code;
        }

        return response()->json($payload);
    }

    public function verifyOtp(Request $req)
    {
        $phone = $this->normalizePhone($req->input('phone'));
        $code = $this->normalizePhone($req->input('code'));
        $otp = Otp::where('phone', $phone)->where('is_reset', false)->latest()->first();

        if (! $otp) {
            throw ValidationException::withMessages(['code' => 'ابتدا کد تایید را درخواست کنید.']);
        }
        if (now()->gt($otp->expires_at)) {
            throw ValidationException::withMessages(['code' => 'کد تایید منقضی شده است. دوباره درخواست دهید.']);
        }
        if ($otp->code !== $code) {
            throw ValidationException::withMessages(['code' => 'کد واردشده صحیح نیست.']);
        }

        $user = User::where('phone', $phone)->first();
        if (! $user) {
            throw ValidationException::withMessages([
                'phone' => 'حسابی با این شماره وجود ندارد. ابتدا ثبت‌نام کنید.',
            ])->status(404);
        }
        if ($user->status === 'suspended') {
            abort(403, 'حساب کاربری شما توسط مدیر تعلیق شده است.');
        }
        if ($user->role === 'admin') {
            abort(403, 'حساب مدیریت باید از مسیر ورود ادمین وارد شود.');
        }
        $otp->delete();

        return response()->json($this->issue($user));
    }

    public function forgotPassword(Request $req)
    {
        $id = $this->normalizePhone($req->input('identifier'));
        $user = User::where('phone', $id)->orWhere('email', $req->input('identifier'))->first();
        if (! $user) {
            abort(404, 'کاربری با این مشخصات یافت نشد.');
        }
        $code = (string) random_int(10000, 99999);
        Otp::where('phone', $user->phone)->delete();
        Otp::create(['phone' => $user->phone, 'code' => $code, 'is_reset' => true, 'expires_at' => now()->addSeconds(300)]);

        return response()->json(['sent' => true, 'phone' => $user->phone, 'dev_code' => $code]);
    }

    public function resetPassword(Request $req)
    {
        $id = $this->normalizePhone($req->input('identifier'));
        $code = $this->normalizePhone($req->input('code'));
        $user = User::where('phone', $id)->orWhere('email', $req->input('identifier'))->first();
        if (! $user) {
            abort(404, 'کاربر یافت نشد.');
        }
        $otp = Otp::where('phone', $user->phone)->where('is_reset', true)->latest()->first();
        if (! $otp || $otp->code !== $code) {
            throw ValidationException::withMessages(['code' => 'کد بازیابی صحیح نیست.']);
        }
        if (now()->gt($otp->expires_at)) {
            throw ValidationException::withMessages(['code' => 'کد بازیابی منقضی شده است.']);
        }
        $user->update(['password' => $req->input('password')]);
        $otp->delete();

        return response()->json(['message' => 'رمز عبور با موفقیت تغییر کرد.']);
    }

    public function me(Request $req)
    {
        return response()->json(Transform::user($req->user()->fresh('addresses'), true));
    }

    public function logout(Request $req)
    {
        $req->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'خروج انجام شد.']);
    }

    public function updateProfile(Request $req)
    {
        $user = $req->user();
        $patch = [];
        foreach (['name', 'email'] as $f) {
            if ($req->has($f)) {
                $patch[$f] = $req->input($f);
            }
        }
        if ($req->filled('phone')) {
            $phone = $this->normalizePhone($req->input('phone'));
            if (! preg_match('/^09\d{9}$/', $phone)) {
                throw ValidationException::withMessages(['phone' => 'شماره موبایل معتبر نیست.']);
            }
            if (User::where('phone', $phone)->where('id', '!=', $user->id)->exists()) {
                throw ValidationException::withMessages(['phone' => 'این شماره قبلاً ثبت شده است.']);
            }
            $patch['phone'] = $phone;
        }
        $user->update($patch);

        return response()->json(Transform::user($user->fresh('addresses'), true));
    }

    public function changePassword(Request $req)
    {
        $user = $req->user();
        if ($user->password && ! Hash::check($req->input('current', ''), $user->password)) {
            throw ValidationException::withMessages(['current' => 'رمز فعلی صحیح نیست.']);
        }
        $user->update(['password' => $req->input('next')]);

        return response()->json(['message' => 'رمز عبور تغییر کرد.']);
    }

    /* ------------------------------------------------------------- آدرس‌ها */

    public function addAddress(Request $req)
    {
        $addr = $req->user()->addresses()->create($req->only([
            'title', 'country', 'province', 'city', 'line', 'postal_code', 'lat', 'lng',
        ]));
        return response()->json($addr);
    }

    public function updateAddress(Request $req, $id)
    {
        $addr = $req->user()->addresses()->findOrFail($id);
        $addr->update($req->only(['title', 'country', 'province', 'city', 'line', 'postal_code', 'lat', 'lng']));
        return response()->json($addr);
    }

    public function deleteAddress(Request $req, $id)
    {
        $req->user()->addresses()->where('id', $id)->delete();
        return response()->json(['message' => 'آدرس حذف شد.']);
    }
}
