<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Violation extends Model {
    protected $guarded = [];
    protected $casts = ['resolved_at' => 'datetime'];
    public function customer() { return $this->belongsTo(User::class, 'customer_id'); }
    public function technician() { return $this->belongsTo(Technician::class); }
    public function request() { return $this->belongsTo(ServiceRequest::class, 'request_id'); }
}
