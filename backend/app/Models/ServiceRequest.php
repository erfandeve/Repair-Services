<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class ServiceRequest extends Model {
    protected $guarded = [];
    protected $casts = [
        'images' => 'array', 'address' => 'array', 'timeline' => 'array',
        'visit' => 'array', 'extra_requests' => 'array',
        'settlement' => 'array', 'progress_notes' => 'array',
        'terms_accepted' => 'boolean', 'budget' => 'integer', 'final_price' => 'integer',
        'paid_amount' => 'integer', 'quote' => 'array',
        'progress' => 'integer',
        'accepted_at' => 'datetime', 'started_at' => 'datetime',
        'completed_at' => 'datetime',
    ];
    public function customer() { return $this->belongsTo(User::class, 'customer_id'); }
    public function category() { return $this->belongsTo(Category::class); }
    public function technician() { return $this->belongsTo(Technician::class); }
    public function payments() { return $this->hasMany(Payment::class, 'request_id'); }
    public function review() { return $this->hasOne(Review::class, 'request_id'); }
}
