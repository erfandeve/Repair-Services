<?php

use Illuminate\Support\Facades\Broadcast;

/*
 * کانال‌های خصوصی ریل‌تایم:
 *   user.{id}     → فقط خودِ همان کاربر (اعلان‌ها و تغییر داده‌های مربوط به او)
 *   technicians   → همه‌ی متخصصان (ظاهر/حذف‌شدن درخواست‌های در دسترس)
 *   admins        → مدیران (به‌روزرسانی زنده‌ی داشبورد و لیست‌ها)
 */

Broadcast::channel('user.{id}', fn ($user, $id) => (int) $user->id === (int) $id);

Broadcast::channel('technicians', fn ($user) => $user->role === 'technician');

Broadcast::channel('admins', fn ($user) => $user->role === 'admin');
