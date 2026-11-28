<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class TicketMessage extends Model {
    protected $guarded = [];
    public function ticket() { return $this->belongsTo(Ticket::class); }
    public function sender() { return $this->belongsTo(User::class, 'sender_id'); }
}
