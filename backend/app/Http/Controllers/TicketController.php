<?php

namespace App\Http\Controllers;

use App\Models\Ticket;
use App\Models\TicketMessage;
use App\Support\Notify;
use App\Support\Transform;
use Illuminate\Http\Request;

class TicketController extends Controller
{
    public function index(Request $req)
    {
        $q = Ticket::where('user_id', $req->user()->id)->orderByDesc('updated_at');
        if (($s = $req->input('status')) && $s !== 'all') {
            $q->where('status', $s);
        }
        return response()->json($q->get()->map(fn ($t) => Transform::ticket($t)));
    }

    public function show(Request $req, $id)
    {
        $t = Ticket::findOrFail($id);
        if (! $req->user()->isAdmin() && $t->user_id !== $req->user()->id) {
            abort(403, 'دسترسی به این تیکت ندارید.');
        }
        return response()->json(Transform::ticket($t));
    }

    public function store(Request $req)
    {
        $data = $req->validate([
            'subject' => 'required|string|min:5',
            'department' => 'required|string',
            'priority' => 'required|string',
            'body' => 'required|string|min:15',
            'request_id' => 'nullable|integer',
        ]);
        $user = $req->user();

        $ticket = Ticket::create([
            'user_id' => $user->id,
            'subject' => $data['subject'],
            'department' => $data['department'],
            'priority' => $data['priority'],
            'status' => 'open',
            'request_id' => $data['request_id'] ?? null,
        ]);
        TicketMessage::create([
            'ticket_id' => $ticket->id, 'sender_id' => $user->id,
            'sender_role' => $user->role, 'body' => $data['body'],
        ]);
        Notify::push(1, 'new_ticket', 'تیکت جدید', "{$user->name}: {$data['subject']}", "/admin/tickets/{$ticket->id}");

        return response()->json(Transform::ticket($ticket->fresh()));
    }

    public function reply(Request $req, $id)
    {
        $ticket = Ticket::findOrFail($id);
        $user = $req->user();
        if (! $user->isAdmin() && $ticket->user_id !== $user->id) {
            abort(403, 'دسترسی به این تیکت ندارید.');
        }
        abort_if($ticket->status === 'closed', 422, 'این تیکت بسته شده است.');

        TicketMessage::create([
            'ticket_id' => $ticket->id, 'sender_id' => $user->id,
            'sender_role' => $user->role, 'body' => $req->input('body'),
        ]);
        // پاسخ ادمین ⇒ «در حال بررسی»؛ پاسخ کاربر ⇒ برگشت به «باز»
        $ticket->update(['status' => $user->isAdmin() ? 'pending' : 'open']);

        if ($user->isAdmin()) {
            Notify::push($ticket->user_id, 'ticket_reply', 'پاسخ پشتیبانی', "پشتیبانی به تیکت «{$ticket->subject}» پاسخ داد.", "/panel/tickets/{$ticket->id}");
        } else {
            Notify::push(1, 'ticket_reply', 'پاسخ کاربر روی تیکت', "{$user->name}: {$ticket->subject}", "/admin/tickets/{$ticket->id}");
        }

        return response()->json(Transform::ticket($ticket->fresh()));
    }

    public function close(Request $req, $id)
    {
        $ticket = Ticket::findOrFail($id);
        $user = $req->user();
        if (! $user->isAdmin() && $ticket->user_id !== $user->id) {
            abort(403, 'دسترسی به این تیکت ندارید.');
        }
        $ticket->update(['status' => 'closed']);
        if ($user->isAdmin() && $ticket->user_id !== $user->id) {
            Notify::push($ticket->user_id, 'ticket_closed', 'تیکت بسته شد', "تیکت «{$ticket->subject}» توسط پشتیبانی بسته شد.", "/panel/tickets/{$ticket->id}");
        }
        return response()->json(Transform::ticket($ticket->fresh()));
    }

    /** همه‌ی تیکت‌ها — فقط ادمین */
    public function all(Request $req)
    {
        $q = Ticket::orderByDesc('updated_at');
        if (($s = $req->input('status')) && $s !== 'all') {
            $q->where('status', $s);
        }
        if (($p = $req->input('priority')) && $p !== 'all') {
            $q->where('priority', $p);
        }
        $rows = $q->get();
        if ($needle = $req->input('q')) {
            $rows = $rows->filter(fn ($t) => str_contains($t->subject, $needle) || str_contains($t->user?->name ?? '', $needle));
        }
        return response()->json($rows->values()->map(fn ($t) => Transform::ticket($t)));
    }
}
