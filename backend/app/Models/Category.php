<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Category extends Model {
    protected $guarded = [];
    protected $casts = ['services' => 'array', 'is_active' => 'boolean', 'base_price' => 'integer'];
}
