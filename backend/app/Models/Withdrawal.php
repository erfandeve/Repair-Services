<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** درخواست تسویه‌ی استادکار به حساب بانکی */
class Withdrawal extends Model
{
    protected $guarded = [];
    protected $casts = [
        'amount' => 'integer',
        'processed_at' => 'datetime',
    ];

    public function technician()
    {
        return $this->belongsTo(Technician::class);
    }
}
