<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Payment extends Model {
    protected $guarded = [];
    protected $casts = ['amount' => 'integer', 'paid_at' => 'datetime'];
    public function request() { return $this->belongsTo(ServiceRequest::class, 'request_id'); }
    public function user() { return $this->belongsTo(User::class); }
}
