<?php

namespace App\Http\Controllers;

use App\Models\Notification;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $req)
    {
        $q = Notification::where('user_id', $req->user()->id)->orderByDesc('created_at');
        if ($req->boolean('unread_only')) {
            $q->where('read', false);
        }
        return response()->json($q->get()->map(fn ($n) => [
            'id' => $n->id, 'user_id' => $n->user_id, 'type' => $n->type,
            'title' => $n->title, 'body' => $n->body, 'link' => $n->link,
            'read' => (bool) $n->read,
            'created_at' => optional($n->created_at)->toIso8601String(),
        ]));
    }

    public function markRead(Request $req, $id)
    {
        Notification::where('user_id', $req->user()->id)->where('id', $id)->update(['read' => true]);
        return response()->json(['message' => 'خوانده شد.']);
    }

    public function markAllRead(Request $req)
    {
        Notification::where('user_id', $req->user()->id)->update(['read' => true]);
        return response()->json(['message' => 'همه اعلان‌ها خوانده شدند.']);
    }
}
