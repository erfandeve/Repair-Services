<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('addresses', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('title')->default('آدرس');
            $t->string('country')->default('ایران');
            $t->string('province')->nullable();
            $t->string('city')->nullable();
            $t->text('line')->nullable();
            $t->string('postal_code', 20)->nullable();
            $t->double('lat')->nullable();
            $t->double('lng')->nullable();
            $t->timestamps();
        });

        Schema::create('categories', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('slug')->unique();
            $t->string('icon')->default('wrench');
            $t->string('color')->default('#22e1ff');
            $t->text('description')->nullable();
            $t->unsignedBigInteger('base_price')->default(0);
            $t->json('services')->nullable();
            $t->boolean('is_active')->default(true);
            $t->timestamps();
        });

        Schema::create('technicians', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->json('category_ids')->nullable();
            $t->unsignedInteger('experience_years')->default(0);
            $t->text('bio')->nullable();
            $t->json('provinces')->nullable();
            $t->json('cities')->nullable();
            $t->json('documents')->nullable();
            $t->enum('verification_status', ['pending', 'approved', 'rejected'])->default('pending');
            $t->text('verification_note')->nullable();
            $t->decimal('rating', 3, 1)->default(0);
            $t->unsignedInteger('reviews_count')->default(0);
            $t->unsignedInteger('jobs_done')->default(0);
            $t->unsignedBigInteger('balance')->default(0);
            $t->unsignedBigInteger('commission_due')->default(0);
            $t->boolean('is_available')->default(true);
            $t->timestamps();
        });

        Schema::create('service_requests', function (Blueprint $t) {
            $t->id();
            $t->foreignId('customer_id')->constrained('users')->cascadeOnDelete();
            $t->foreignId('category_id')->constrained();
            $t->string('service')->nullable();
            $t->string('title');
            $t->text('description');
            $t->unsignedBigInteger('budget')->default(0);
            $t->json('images')->nullable();
            $t->json('address')->nullable();
            $t->enum('status', ['pending','accepted','deposit_paid','in_progress','completed','settled','cancelled'])->default('pending');
            $t->foreignId('technician_id')->nullable()->constrained('technicians')->nullOnDelete();
            $t->unsignedBigInteger('final_price')->nullable();
            $t->json('timeline')->nullable();
            $t->unsignedTinyInteger('progress')->default(0);
            $t->boolean('terms_accepted')->default(false);
            $t->json('deposit')->nullable();
            $t->json('visit')->nullable();
            $t->json('extra_requests')->nullable();
            $t->json('settlement')->nullable();
            $t->json('progress_notes')->nullable();
            $t->text('cancel_reason')->nullable();
            $t->timestamp('accepted_at')->nullable();
            $t->timestamp('started_at')->nullable();
            $t->timestamp('completed_at')->nullable();
            $t->timestamp('settled_at')->nullable();
            $t->timestamps();
        });

        Schema::create('payments', function (Blueprint $t) {
            $t->id();
            $t->foreignId('request_id')->nullable()->constrained('service_requests')->nullOnDelete();
            $t->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $t->enum('type', ['deposit', 'settlement', 'commission'])->default('settlement');
            $t->unsignedBigInteger('amount');
            $t->string('gateway')->default('internal');
            $t->enum('status', ['pending', 'success', 'failed'])->default('pending');
            $t->string('ref_code')->nullable();
            $t->string('card_mask')->nullable();
            $t->timestamp('paid_at')->nullable();
            $t->timestamps();
        });

        Schema::create('reviews', function (Blueprint $t) {
            $t->id();
            $t->foreignId('request_id')->constrained('service_requests')->cascadeOnDelete();
            $t->foreignId('customer_id')->constrained('users')->cascadeOnDelete();
            $t->foreignId('technician_id')->constrained('technicians')->cascadeOnDelete();
            $t->unsignedTinyInteger('rating');
            $t->text('comment')->nullable();
            $t->timestamps();
        });

        Schema::create('violations', function (Blueprint $t) {
            $t->id();
            $t->foreignId('request_id')->nullable()->constrained('service_requests')->nullOnDelete();
            $t->foreignId('customer_id')->constrained('users')->cascadeOnDelete();
            $t->foreignId('technician_id')->nullable()->constrained('technicians')->nullOnDelete();
            $t->string('type');
            $t->text('description');
            $t->enum('status', ['open', 'resolved'])->default('open');
            $t->string('resolution')->nullable();
            $t->text('resolution_note')->nullable();
            $t->timestamp('resolved_at')->nullable();
            $t->timestamps();
        });

        Schema::create('product_categories', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('slug')->unique();
            $t->string('icon')->default('box');
            $t->timestamps();
        });

        Schema::create('products', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('slug')->unique();
            $t->foreignId('category_id')->constrained('product_categories')->cascadeOnDelete();
            $t->unsignedBigInteger('price')->default(0);
            $t->unsignedBigInteger('discount_price')->nullable();
            $t->unsignedInteger('stock')->default(0);
            $t->string('brand')->nullable();
            $t->text('description')->nullable();
            $t->json('specs')->nullable();
            $t->json('images')->nullable();
            $t->boolean('is_featured')->default(false);
            $t->boolean('is_active')->default(true);
            $t->decimal('rating', 3, 1)->default(0);
            $t->unsignedInteger('sold')->default(0);
            $t->timestamps();
        });

        Schema::create('tickets', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $t->string('subject');
            $t->string('department')->default('عمومی');
            $t->enum('priority', ['low', 'normal', 'high', 'urgent'])->default('normal');
            $t->enum('status', ['open', 'pending', 'closed'])->default('open');
            $t->foreignId('request_id')->nullable()->constrained('service_requests')->nullOnDelete();
            $t->timestamps();
        });

        Schema::create('ticket_messages', function (Blueprint $t) {
            $t->id();
            $t->foreignId('ticket_id')->constrained('tickets')->cascadeOnDelete();
            $t->foreignId('sender_id')->constrained('users')->cascadeOnDelete();
            $t->string('sender_role');
            $t->text('body');
            $t->timestamps();
        });

        Schema::create('notifications', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $t->string('type');
            $t->string('title');
            $t->text('body')->nullable();
            $t->string('link')->nullable();
            $t->boolean('read')->default(false);
            $t->timestamps();
        });

        Schema::create('settings', function (Blueprint $t) {
            $t->id();
            $t->json('payload');
            $t->timestamps();
        });

        Schema::create('otps', function (Blueprint $t) {
            $t->id();
            $t->string('phone', 20)->index();
            $t->string('code', 6);
            $t->boolean('is_reset')->default(false);
            $t->timestamp('expires_at');
            $t->timestamps();
        });
    }

    public function down(): void
    {
        foreach ([
            'otps','settings','notifications','ticket_messages','tickets','products',
            'product_categories','violations','reviews','payments','service_requests',
            'technicians','categories','addresses',
        ] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
