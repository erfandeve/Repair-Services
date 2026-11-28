<?php

namespace App\Events;

use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;

/**
 * رویداد عمومیِ ریل‌تایم. فرانت‌اند با دریافتش داده‌های صفحه را بی‌صدا تازه
 * می‌کند؛ اگر `notification` داشته باشد، اعلان هم نمایش می‌دهد.
 *
 * ShouldBroadcastNow ⇒ بدون نیاز به queue worker، همان لحظه ارسال می‌شود.
 */
class LiveUpdate implements ShouldBroadcastNow
{
    use Dispatchable;

    /**
     * @param  string[]  $channels  نام کانال‌های خصوصی (بدون پیشوند private-)
     */
    public function __construct(
        public array $channels,
        public string $topic,
        public ?array $notification = null,
        public ?int $entityId = null,
    ) {}

    public function broadcastOn(): array
    {
        return array_map(fn ($c) => new PrivateChannel($c), $this->channels);
    }

    public function broadcastAs(): string
    {
        return 'live';
    }

    public function broadcastWith(): array
    {
        return [
            'topic' => $this->topic,
            'id' => $this->entityId,
            'notification' => $this->notification,
        ];
    }
}
