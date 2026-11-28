<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Technician extends Model {
    protected $guarded = [];
    protected $casts = [
        'category_ids' => 'array', 'provinces' => 'array', 'cities' => 'array',
        'documents' => 'array', 'is_available' => 'boolean', 'rating' => 'float',
        'balance' => 'integer', 'commission_due' => 'integer',
    ];
    protected $appends = ['is_blocked'];
    public function user() { return $this->belongsTo(User::class); }
    public function jobs() { return $this->hasMany(ServiceRequest::class); }
    public function withdrawals() { return $this->hasMany(Withdrawal::class); }
    public function getIsBlockedAttribute() { return (int) $this->commission_due > 0; }
    public function categories() {
        return Category::whereIn('id', $this->category_ids ?? [])->get();
    }
}
