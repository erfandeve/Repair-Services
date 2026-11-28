<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Review extends Model {
    protected $guarded = [];
    protected $casts = ['rating' => 'integer'];
    public function customer() { return $this->belongsTo(User::class, 'customer_id'); }
    public function request() { return $this->belongsTo(ServiceRequest::class, 'request_id'); }
    public function technician() { return $this->belongsTo(Technician::class); }
}
