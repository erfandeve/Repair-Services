<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Notification;
use App\Models\Payment;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\Review;
use App\Models\ServiceRequest;
use App\Models\Setting;
use App\Models\Technician;
use App\Models\Ticket;
use App\Models\TicketMessage;
use App\Models\User;
use App\Support\Placeholder;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    private function ago(float $d): string
    {
        return now()->subMinutes((int) round($d * 1440))->toDateTimeString();
    }

    private function ahead(float $d): string
    {
        return now()->addMinutes((int) round($d * 1440))->toDateTimeString();
    }

    public function run(): void
    {
        /* ---------------------------------------------------------- settings */
        Setting::create(['payload' => [
            'site_name' => 'اوستاپ',
            'tagline' => 'اوستاپ — تعمیر آنلاین تاسیسات، سریع و مطمئن',
            'logo' => '/logo.svg',
            'phone' => '09192434245',
            'support_phone' => '09192434245',
            'email' => 'etahmasbi09@gmail.com',
            'landline' => '01732531926',
            'postal_code' => '4913817436',
            'address' => 'گلستان، گرگان، محله‌ی آموزشگاه جنگل، خیابان بهشت ۹، کوچه‌ی حسین‌پور (ولیعصر)، پلاک ۳۶، طبقه ۲',
            'working_hours' => 'شنبه تا پنجشنبه، ۸ صبح تا ۹ شب — پشتیبانی اضطراری ۲۴ ساعته',
            'socials' => [
                'youtube' => 'https://www.youtube.com/channel/UCWmCUfMKXzn9khOKPdLrLlg',
                'aparat' => 'https://www.aparat.com/ostupp',
            ],
            'commission_percent' => 10,
            'about' => 'اوستاپ پلتفرم تعمیر آنلاین تاسیسات ساختمان است و مشتری را بدون واسطه به استادکار تاییدشده وصل می‌کند. درخواست خود را در اوستاپ ثبت می‌کنید، نزدیک‌ترین استادکارِ هم‌تخصص آن را می‌پذیرد، هزینه را قبل از شروع کار پرداخت می‌کنید و مبلغ تا تحویل کار نزد اوستاپ امانت می‌ماند.',
            'hero_slides' => [
                ['id' => 1, 'title' => 'اوستاپ، تعمیر آنلاین تاسیسات', 'subtitle' => 'درخواستت رو در اوستاپ ثبت کن؛ نزدیک‌ترین استادکار تاییدشده اون رو می‌پذیره و با قیمت مشخص میاد.', 'image' => '/hero-1672.webp', 'srcset' => '/hero-640.webp 640w, /hero-960.webp 960w, /hero-1280.webp 1280w, /hero-1672.webp 1672w', 'image_alt' => 'اوستاپ — تعمیر آنلاین تاسیسات: ثبت درخواست با موبایل و انجام کار توسط استادکار تاییدشده در محل', 'cta' => ['label' => 'ثبت درخواست', 'href' => '/panel/requests/new'], 'badge' => 'بیش از ۱٬۲۰۰ کار موفق'],
                ['id' => 2, 'title' => 'پرداخت امن و امانی', 'subtitle' => 'هزینه تا پایان کار نزد اوستاپ امانت می‌ماند؛ بعد از تحویل کار به استادکار پرداخت می‌شود.', 'image' => '/hero-1672.webp', 'srcset' => '/hero-640.webp 640w, /hero-960.webp 960w, /hero-1280.webp 1280w, /hero-1672.webp 1672w', 'image_alt' => 'پرداخت امن در اوستاپ؛ هزینه تا تحویل کار نزد پلتفرم امانت می‌ماند', 'cta' => ['label' => 'نحوه کار پلتفرم', 'href' => '/how-it-works'], 'badge' => 'ضمانت بازگشت وجه'],
                ['id' => 3, 'title' => 'استادکاری؟ کارِ نزدیک خودت رو بگیر', 'subtitle' => 'ثبت‌نام کن، تخصص و منطقه‌ات رو مشخص کن و درخواست‌های اطرافت رو بلافاصله ببین.', 'image' => '/hero-1672.webp', 'srcset' => '/hero-640.webp 640w, /hero-960.webp 960w, /hero-1280.webp 1280w, /hero-1672.webp 1672w', 'image_alt' => 'استادکار تاسیسات در حال تعمیر آبگرمکن دیواری با سفارش آنلاین اوستاپ', 'cta' => ['label' => 'ثبت‌نام متخصص', 'href' => '/register?role=technician'], 'badge' => 'تسویه سریع درآمد'],
            ],
            'pages' => [
                'about' => ['title' => 'درباره اوستاپ', 'body' => "اوستاپ با یک ایده‌ی ساده شروع شد: پیدا کردن استادکار قابل‌اعتماد باید به‌اندازه‌ی ثبت یک درخواست ساده باشد.\n\nما درخواست شما را به نزدیک‌ترین استادکار تاییدشده‌ای که آن را می‌پذیرد وصل می‌کنیم. مدارک هر استادکار پیش از فعال‌سازی حساب توسط تیم ما بررسی می‌شود.\n\nپرداخت پیش از شروع کار انجام می‌شود و مبلغ تا تحویل کار نزد اوستاپ امانت می‌ماند؛ پس از تایید اتمام کار، سهم استادکار آزاد می‌شود."],
                'contact' => ['title' => 'تماس با ما', 'body' => 'تیم پشتیبانی ما شنبه تا پنجشنبه از ۸ صبح تا ۹ شب پاسخگوی شماست. برای مشکلات اضطراری (نشت گاز، ترکیدگی لوله) خط ۲۴ ساعته در دسترس است.'],
                'terms' => ['title' => 'قوانین و مقررات', 'body' => 'استفاده از خدمات اوستاپ به معنی پذیرش قوانین پلتفرم است. مسئولیت پرداخت‌های نقدی خارج از پلتفرم بر عهده‌ی خود کاربران است و پلتفرم تنها نقش واسط را دارد.'],
            ],
            'stats' => ['projects' => 1240, 'technicians' => 820, 'cities' => 32, 'satisfaction' => 96],
        ]]);

        /* -------------------------------------------------------- categories */
        $cats = [
            [1, 'نصب لوازم بهداشتی', 'sanitary', 'droplet', '#22e1ff', 'نصب روشویی، توالت فرنگی، باکس آینه و لوازم بهداشتی', 350000, ['نصاب لوازم بهداشتی', 'نصب روشویی', 'نصب توالت فرنگی', 'نصب باکس آینه']],
            [2, 'شیرآلات و فلاش‌تانک', 'faucets', 'droplet', '#5ceeff', 'نصب و تعمیر شیرآلات و فلاش‌تانک', 250000, ['نصب شیرآلات', 'تعمیر شیرآلات', 'نصب و تعمیر فلاش‌تانک']],
            [3, 'پمپ و مخزن آب', 'pump', 'gauge', '#2e7dff', 'نصب و تعمیر پمپ آب و مخزن', 400000, ['نصب پمپ و مخزن', 'تعمیر پمپ آب']],
            [4, 'آبگرمکن', 'waterheater', 'flame', '#f5a524', 'نصب، تعمیر و جرم‌گیری آبگرمکن دیواری و مخزنی', 320000, ['تعمیر آبگرمکن دیواری', 'نصب آبگرمکن دیواری', 'نصب آبگرمکن مخزنی', 'جرم‌گیری و سرویس آبگرمکن']],
            [5, 'لوله‌کشی و فاضلاب', 'plumbing', 'pipe', '#35d07f', 'لوله‌کشی آب و فاضلاب، پکیج پنج‌لایه و فنرزنی', 300000, ['لوله‌کشی فاضلاب سرد و گرم', 'لوله‌کشی پکیج پنج‌لایه', 'فنرزنی کفشور', 'فنرزنی آشپزخانه، حمام و توالت', 'کلیه خدمات لوله‌کشی']],
            [6, 'کولر و اسپلیت', 'hvac', 'fan', '#f4506a', 'نصب و تعمیر اسپلیت و سرویس فن مجتمع تجاری', 480000, ['نصب اسپلیت', 'تعمیر اسپلیت', 'سرویس فن مجتمع تجاری']],
            [7, 'نصب و خرید تجهیزات', 'supply', 'box', '#6aa5ff', 'مشاوره خرید و نصب تجهیزات تاسیساتی', 200000, ['خرید و نصب تجهیزات']],
        ];
        foreach ($cats as [$id, $name, $slug, $icon, $color, $description, $base, $services]) {
            Category::create([
                'id' => $id, 'name' => $name, 'slug' => $slug, 'icon' => $icon, 'color' => $color,
                'description' => $description, 'base_price' => $base, 'services' => $services, 'is_active' => true,
            ]);
        }

        /* ----------------------------------------------------------- users */
        $mk = fn ($id, $name, $email, $phone, $role, $status) => User::create([
            'id' => $id, 'name' => $name, 'email' => $email, 'phone' => $phone,
            'password' => '123456', 'role' => $role, 'status' => $status,
            'avatar' => Placeholder::avatar($name),
        ]);

        $mk(1, 'مدیر سامانه', 'admin@tasisatpro.ir', '09120000000', 'admin', 'active');
        $sara = $mk(2, 'سارا محمدی', 'sara@example.com', '09121112233', 'customer', 'active');
        $reza = $mk(3, 'رضا کریمی', 'reza@example.com', '09122223344', 'customer', 'active');
        $mk(4, 'مینا رستمی', 'mina@example.com', '09123334455', 'customer', 'active');
        $mk(5, 'استاد حسین نجفی', 'hossein@example.com', '09124445566', 'technician', 'active');
        $mk(6, 'استاد علی صادقی', 'ali@example.com', '09125556677', 'technician', 'active');
        $mk(7, 'استاد محمد باقری', 'mohammad@example.com', '09126667788', 'technician', 'active');
        $mk(8, 'استاد یاسر امینی', 'yaser@example.com', '09127778899', 'technician', 'pending');

        $sara->addresses()->create(['title' => 'خانه', 'country' => 'ایران', 'province' => 'گلستان', 'city' => 'گرگان', 'line' => 'سعادت‌آباد، بلوار دریا، کوچه بهار، پلاک ۱۲، واحد ۵', 'postal_code' => '1998765432', 'lat' => 35.7797, 'lng' => 51.3742]);
        $reza->addresses()->create(['title' => 'دفتر کار', 'country' => 'ایران', 'province' => 'گلستان', 'city' => 'علی‌آباد کتول', 'line' => 'خیابان امام خمینی، مجتمع اداری پارس، طبقه ۳', 'postal_code' => '8163745120', 'lat' => 32.6125, 'lng' => 51.6638]);

        /* ------------------------------------------------------- technicians */
        Technician::create(['id' => 1, 'user_id' => 5, 'category_ids' => [1, 2, 5], 'experience_years' => 12, 'bio' => 'دوازده سال سابقه نصب لوازم بهداشتی و لوله‌کشی ساختمان. عضو اتحادیه تاسیسات گلستان.', 'provinces' => ['گلستان'], 'cities' => ['گرگان', 'آق‌قلا', 'کردکوی'], 'documents' => [['name' => 'کارت مهارت فنی‌وحرفه‌ای', 'file' => Placeholder::image('doc1', '', 'box', 600, 400)]], 'verification_status' => 'approved', 'rating' => 4.8, 'reviews_count' => 34, 'jobs_done' => 41, 'balance' => 18400000, 'commission_due' => 0, 'is_available' => true]);
        Technician::create(['id' => 2, 'user_id' => 6, 'category_ids' => [3, 4], 'experience_years' => 8, 'bio' => 'متخصص نصب و تعمیر پمپ و آبگرمکن. دارای پروانه اشتغال.', 'provinces' => ['گلستان'], 'cities' => ['گرگان', 'علی‌آباد کتول', 'گنبد کاووس'], 'documents' => [['name' => 'پروانه اشتغال', 'file' => Placeholder::image('doc2', '', 'gauge', 600, 400)]], 'verification_status' => 'approved', 'rating' => 4.6, 'reviews_count' => 21, 'jobs_done' => 27, 'balance' => 9250000, 'commission_due' => 0, 'is_available' => true]);
        Technician::create(['id' => 3, 'user_id' => 7, 'category_ids' => [6, 5], 'experience_years' => 6, 'bio' => 'نصب و سرویس اسپلیت و فن مجتمع تجاری، لوله‌کشی و فنرزنی.', 'provinces' => ['گلستان'], 'cities' => ['گرگان', 'بندر ترکمن', 'کردکوی'], 'documents' => [], 'verification_status' => 'approved', 'rating' => 4.9, 'reviews_count' => 15, 'jobs_done' => 19, 'balance' => 6100000, 'commission_due' => 0, 'is_available' => true]);
        Technician::create(['id' => 4, 'user_id' => 8, 'category_ids' => [2, 5], 'experience_years' => 3, 'bio' => 'نصب شیرآلات و لوله‌کش، فعال در گرگان و حومه.', 'provinces' => ['گلستان'], 'cities' => ['گرگان', 'آزادشهر'], 'documents' => [['name' => 'گواهی دوره لوله‌کشی', 'file' => Placeholder::image('doc3', '', 'pipe', 600, 400)]], 'verification_status' => 'pending', 'rating' => 0, 'reviews_count' => 0, 'jobs_done' => 0, 'balance' => 0, 'commission_due' => 0, 'is_available' => true]);

        /* --------------------------------------------------- service_requests */
        $addr1 = ['country' => 'ایران', 'province' => 'گلستان', 'city' => 'گرگان', 'line' => 'سعادت‌آباد، بلوار دریا، کوچه بهار، پلاک ۱۲، واحد ۵', 'lat' => 35.7797, 'lng' => 51.3742];
        $addr2 = ['country' => 'ایران', 'province' => 'گلستان', 'city' => 'علی‌آباد کتول', 'line' => 'خیابان امام خمینی، مجتمع اداری پارس، طبقه ۳', 'lat' => 32.6125, 'lng' => 51.6638];
        $addr3 = ['country' => 'ایران', 'province' => 'گلستان', 'city' => 'گنبد کاووس', 'line' => 'گوهردشت، خیابان ۴۵، پلاک ۸', 'lat' => 35.8355, 'lng' => 50.9915];
        $addr4 = ['country' => 'ایران', 'province' => 'گلستان', 'city' => 'گرگان', 'line' => 'میرداماد، خیابان نفت، پلاک ۴۴', 'lat' => 35.7601, 'lng' => 51.4241];
        $noVisit = ['status' => 'none', 'requested_at' => null, 'responded_at' => null];

        ServiceRequest::create(['id' => 1001, 'customer_id' => 2, 'category_id' => 1, 'service' => 'نصب توالت فرنگی', 'title' => 'نصب توالت فرنگی جدید در سرویس بهداشتی', 'description' => 'توالت فرنگی خریداری شده و باید نصب شود. توالت ایرانی قبلی هم باید برداشته شود. لطفاً با تجربه بیایید.', 'budget' => 900000, 'images' => [Placeholder::image('req1a', 'توالت فرنگی', 'drop')], 'address' => $addr1, 'status' => 'completed', 'technician_id' => 1, 'final_price' => 850000, 'timeline' => ['start_date' => $this->ago(20), 'end_date' => $this->ago(19), 'days' => 1], 'progress' => 100, 'terms_accepted' => true, 'paid_amount' => 850000, 'settlement' => ['method' => 'online', 'status' => 'success', 'confirmed_at' => $this->ago(19)], 'visit' => $noVisit, 'extra_requests' => [], 'progress_notes' => [], 'accepted_at' => $this->ago(21), 'started_at' => $this->ago(20), 'completed_at' => $this->ago(19), 'created_at' => $this->ago(22)]);
        ServiceRequest::create(['id' => 1002, 'customer_id' => 2, 'category_id' => 6, 'service' => 'نصب اسپلیت', 'title' => 'نصب اسپلیت ۱۸ هزار در پذیرایی', 'description' => 'اسپلیت خریداری شده، نیاز به نصب کامل با لوله‌کشی و شارژ گاز دارد.', 'budget' => 1500000, 'images' => [Placeholder::image('req2', 'اسپلیت', 'fan')], 'address' => $addr1, 'status' => 'in_progress', 'technician_id' => 1, 'final_price' => 1300000, 'timeline' => ['start_date' => $this->ago(1), 'end_date' => $this->ahead(1), 'days' => 2], 'progress' => 45, 'terms_accepted' => true, 'paid_amount' => 1300000, 'settlement' => ['method' => 'online', 'status' => 'success', 'confirmed_at' => $this->ago(3)], 'visit' => ['status' => 'accepted', 'requested_at' => $this->ago(4), 'responded_at' => $this->ago(4)], 'extra_requests' => [], 'progress_notes' => [['note' => 'براکت نصب شد و لوله‌کشی انجام شد.', 'progress' => 45, 'at' => $this->ago(1)]], 'accepted_at' => $this->ago(4), 'started_at' => $this->ago(1), 'created_at' => $this->ago(5)]);
        ServiceRequest::create(['id' => 1003, 'customer_id' => 3, 'category_id' => 4, 'service' => 'تعمیر آبگرمکن دیواری', 'title' => 'آبگرمکن دیواری آب گرم نمی‌کند', 'description' => 'آبگرمکن دیواری روشن می‌شود ولی آب گرم نمی‌آید. احتمالاً مشعل یا ترموستات مشکل دارد.', 'budget' => 700000, 'images' => [Placeholder::image('req3', 'آبگرمکن', 'gauge')], 'address' => $addr2, 'status' => 'accepted', 'technician_id' => 2, 'final_price' => 650000, 'timeline' => ['start_date' => $this->ahead(1), 'end_date' => $this->ahead(2), 'days' => 1], 'progress' => 0, 'terms_accepted' => false, 'visit' => $noVisit, 'extra_requests' => [], 'progress_notes' => [], 'accepted_at' => $this->ago(1), 'created_at' => $this->ago(2)]);
        ServiceRequest::create(['id' => 1004, 'customer_id' => 3, 'category_id' => 3, 'service' => 'تعمیر پمپ آب', 'title' => 'پمپ آب ساختمان مدام روشن و خاموش می‌شود', 'description' => 'پمپ آب مجتمع مدام روشن و خاموش می‌شود و فشار آب افت کرده. احتمالاً کلید اتوماتیک مشکل دارد.', 'budget' => 1200000, 'images' => [], 'address' => $addr3, 'status' => 'pending', 'progress' => 0, 'visit' => $noVisit, 'extra_requests' => [], 'progress_notes' => [], 'created_at' => $this->ago(0.4)]);
        ServiceRequest::create(['id' => 1005, 'customer_id' => 4, 'category_id' => 1, 'service' => 'نصب روشویی', 'title' => 'نصب روشویی و باکس آینه در سرویس بهداشتی', 'description' => 'روشویی کابینتی و باکس آینه خریداری شده، نیاز به نصب کامل با شیرآلات دارد.', 'budget' => 800000, 'images' => [Placeholder::image('req5a', 'روشویی', 'drop')], 'address' => $addr4, 'status' => 'pending', 'progress' => 0, 'visit' => $noVisit, 'extra_requests' => [], 'progress_notes' => [], 'created_at' => $this->ago(1.2)]);
        ServiceRequest::create(['id' => 1006, 'customer_id' => 4, 'category_id' => 2, 'service' => 'تعمیر شیرآلات', 'title' => 'شیر مخلوط آشپزخانه چکه می‌کند', 'description' => 'شیر مخلوط اهرمی آشپزخانه از قسمت اهرم چکه می‌کند. احتمالاً کارتریج باید عوض شود.', 'budget' => 400000, 'images' => [], 'address' => $addr4, 'status' => 'cancelled', 'progress' => 0, 'cancel_reason' => 'مشکل خودم حل شد.', 'visit' => $noVisit, 'extra_requests' => [], 'progress_notes' => [], 'created_at' => $this->ago(10)]);
        ServiceRequest::create(['id' => 1007, 'customer_id' => 3, 'category_id' => 5, 'service' => 'فنرزنی آشپزخانه، حمام و توالت', 'title' => 'گرفتگی لوله فاضلاب آشپزخانه', 'description' => 'لوله فاضلاب آشپزخانه گرفته و آب بالا می‌زند. نیاز به فنرزنی دارد.', 'budget' => 500000, 'images' => [Placeholder::image('req7', 'فاضلاب', 'pipe')], 'address' => $addr2, 'status' => 'paid', 'technician_id' => 3, 'final_price' => 480000, 'timeline' => ['start_date' => $this->ahead(1), 'end_date' => $this->ahead(2), 'days' => 1], 'progress' => 0, 'terms_accepted' => true, 'paid_amount' => 480000, 'settlement' => ['method' => 'online', 'status' => 'success', 'confirmed_at' => $this->ago(2)], 'visit' => ['status' => 'accepted', 'requested_at' => $this->ago(3), 'responded_at' => $this->ago(3)], 'extra_requests' => [], 'progress_notes' => [], 'accepted_at' => $this->ago(3), 'created_at' => $this->ago(4)]);

        /* --------------------------------------------------------- payments */
        Payment::create(['request_id' => 1001, 'user_id' => 2, 'type' => 'payment', 'amount' => 850000, 'status' => 'success', 'ref_code' => 'OP-8412-77301', 'card_mask' => '6219-****-****-4471', 'created_at' => $this->ago(21)]);
        Payment::create(['request_id' => 1002, 'user_id' => 2, 'type' => 'payment', 'amount' => 1300000, 'status' => 'success', 'ref_code' => 'OP-9033-51288', 'card_mask' => '6219-****-****-4471', 'created_at' => $this->ago(3)]);
        Payment::create(['request_id' => 1007, 'user_id' => 3, 'type' => 'payment', 'amount' => 480000, 'status' => 'success', 'ref_code' => 'OP-1190-64027', 'card_mask' => '5041-****-****-9902', 'created_at' => $this->ago(2)]);

        /* ---------------------------------------------------------- reviews */
        Review::create(['request_id' => 1001, 'customer_id' => 2, 'technician_id' => 1, 'rating' => 5, 'comment' => 'خیلی تمیز و سریع توالت فرنگی رو نصب کردن. کاملاً راضی بودم و دوباره سفارش می‌دم.', 'created_at' => $this->ago(19)]);

        /* ------------------------------------------------- product categories */
        foreach ([[1, 'شیرآلات', 'faucets', 'droplet'], [2, 'ابزار برقی', 'power-tools', 'zap'], [3, 'لوله و اتصالات', 'pipes', 'pipe'], [4, 'تجهیزات گرمایشی', 'heating', 'flame'], [5, 'ایمنی و کار', 'safety', 'hard-hat']] as [$id, $name, $slug, $icon]) {
            ProductCategory::create(['id' => $id, 'name' => $name, 'slug' => $slug, 'icon' => $icon]);
        }

        $P = fn ($seed, $label, $glyph) => Placeholder::image($seed, $label, $glyph);
        $products = [
            [1, 'شیر مخلوط اهرمی آشپزخانه مدل تیتانیوم', 'titanium-kitchen-mixer', 1, 2450000, 1990000, 24, 'قهرمان', 'شیر مخلوط اهرمی با بدنه برنجی و آبکاری کروم، مجهز به کارتریج سرامیکی ۳۵ میلی‌متری و ضمانت ۵ ساله.', ['جنس' => 'برنج', 'آبکاری' => 'کروم براق', 'گارانتی' => '۵ سال'], [$P('p1a', 'شیر مخلوط', 'drop'), $P('p1b', 'نمای جانبی', 'drop')], true, 4.7, 148],
            [2, 'دریل چکشی ۸۰۰ وات حرفه‌ای', 'hammer-drill-800w', 2, 4900000, null, 12, 'رونیکس', 'دریل چکشی ۸۰۰ وات با کلاچ تنظیم گشتاور، مناسب سوراخ‌کاری بتن، آجر و فلز.', ['توان' => '۸۰۰ وات', 'گارانتی' => '۱۸ ماه'], [$P('p2a', 'دریل چکشی', 'bolt')], true, 4.9, 96],
            [3, 'آبگرمکن دیواری ۲۴۰۰۰ دو مبدل', 'wall-waterheater-24000', 4, 42000000, 38500000, 5, 'ایران رادیاتور', 'آبگرمکن دیواری دو مبدل با ظرفیت ۲۴۰۰۰ کیلوکالری، دارای سیستم ایمنی چندگانه و نمایشگر دیجیتال.', ['ظرفیت' => '۲۴۰۰۰ kcal/h', 'گارانتی' => '۳۶ ماه'], [$P('p3a', 'آبگرمکن دیواری', 'gauge')], true, 4.5, 31],
            [4, 'لوله پنج‌لایه ۱/۲ اینچ (شاخه ۴ متری)', 'multilayer-pipe-half-inch', 3, 480000, null, 180, 'نیوپایپ', 'لوله پنج‌لایه PEX-AL-PEX با مقاومت بالا در برابر فشار و حرارت.', ['سایز' => '۱/۲ اینچ', 'طول' => '۴ متر'], [$P('p4a', 'لوله پنج‌لایه', 'pipe')], false, 4.6, 412],
            [5, 'کلاه ایمنی صنعتی با بند چانه', 'safety-helmet', 5, 390000, 320000, 60, 'هترمن', 'کلاه ایمنی استاندارد کارگاهی از جنس HDPE با سیستم تنظیم چرخشی و بند چانه.', ['جنس' => 'HDPE', 'استاندارد' => 'EN397'], [$P('p5a', 'کلاه ایمنی', 'hardhat')], true, 4.4, 205],
            [6, 'مانومتر فشارسنج آب ۰ تا ۱۰ بار', 'water-pressure-gauge', 3, 620000, null, 40, 'وطنی', 'فشارسنج آب با صفحه ۶۳ میلی‌متری و اتصال ۱/۴ اینچ، مناسب موتورخانه و پمپ آب.', ['بازه' => '۰ تا ۱۰ بار'], [$P('p6a', 'مانومتر', 'gauge')], false, 4.2, 77],
            [7, 'ست آچار فرانسه سه‌تایی کروم وانادیوم', 'wrench-set-3', 2, 1350000, 1180000, 33, 'ایران پتک', 'مجموعه سه‌عددی آچار فرانسه در سایزهای ۶، ۸ و ۱۰ اینچ از جنس فولاد کروم وانادیوم.', ['سایزها' => '۶ / ۸ / ۱۰ اینچ'], [$P('p7a', 'ست آچار', 'wrench')], true, 4.8, 132],
            [8, 'پمپ آب خانگی نیم اسب', 'home-water-pump', 3, 3800000, null, 18, 'پنتاکس', 'پمپ آب خانگی نیم اسب با بدنه چدنی، مناسب افزایش فشار آب واحدهای مسکونی.', ['توان' => '۰.۵ اسب'], [$P('p8a', 'پمپ آب', 'gauge')], false, 4.3, 44],
            [9, 'دستکش کار ضد برش سطح ۵', 'cut-resistant-gloves', 5, 280000, null, 120, 'سیفتی‌پلاس', 'دستکش کار با مقاومت برشی سطح ۵، پوشش نیتریل کف دست.', ['سطح مقاومت' => '۵'], [$P('p9a', 'دستکش ایمنی', 'hardhat')], false, 4.1, 310],
            [10, 'شیر توالت ایرانی مدل آلفا', 'alpha-toilet-valve', 1, 890000, 740000, 0, 'شیبه', 'شیر توالت با بدنه برنجی، آبکاری کروم و شلنگ ۱۲۰ سانتی‌متری استیل.', ['جنس' => 'برنج'], [$P('p10a', 'شیر توالت', 'drop')], false, 4.0, 58],
        ];
        foreach ($products as [$id, $name, $slug, $cid, $price, $disc, $stock, $brand, $desc, $specs, $imgs, $feat, $rating, $sold]) {
            Product::create(['id' => $id, 'name' => $name, 'slug' => $slug, 'category_id' => $cid, 'price' => $price, 'discount_price' => $disc, 'stock' => $stock, 'brand' => $brand, 'description' => $desc, 'specs' => $specs, 'images' => $imgs, 'is_featured' => $feat, 'is_active' => true, 'rating' => $rating, 'sold' => $sold]);
        }

        /* ---------------------------------------------------------- tickets */
        Ticket::create(['id' => 1, 'user_id' => 2, 'subject' => 'مبلغ پرداختی با فاکتور مطابقت ندارد', 'department' => 'مالی', 'priority' => 'high', 'status' => 'pending', 'request_id' => 1002, 'created_at' => $this->ago(2), 'updated_at' => $this->ago(1)]);
        Ticket::create(['id' => 2, 'user_id' => 5, 'subject' => 'تسویه درآمد ماه گذشته انجام نشده', 'department' => 'مالی', 'priority' => 'urgent', 'status' => 'open', 'created_at' => $this->ago(1), 'updated_at' => $this->ago(1)]);
        Ticket::create(['id' => 3, 'user_id' => 3, 'subject' => 'چطور می‌توانم آدرس دوم اضافه کنم؟', 'department' => 'فنی', 'priority' => 'low', 'status' => 'closed', 'created_at' => $this->ago(12), 'updated_at' => $this->ago(11)]);

        TicketMessage::create(['ticket_id' => 1, 'sender_id' => 2, 'sender_role' => 'customer', 'body' => 'سلام. مبلغ فاکتور ۱٬۳۰۰٬۰۰۰ تومان بود ولی از حساب من بیشتر کم شده. لطفا بررسی کنید.', 'created_at' => $this->ago(2)]);
        TicketMessage::create(['ticket_id' => 1, 'sender_id' => 1, 'sender_role' => 'admin', 'body' => 'سلام. تراکنش شما در حال بررسی است. در صورت تایید مغایرت، مبلغ اضافه ظرف ۷۲ ساعت عودت داده می‌شود.', 'created_at' => $this->ago(1)]);
        TicketMessage::create(['ticket_id' => 2, 'sender_id' => 5, 'sender_role' => 'technician', 'body' => 'درآمد ماه گذشته من هنوز واریز نشده. لطفا پیگیری کنید.', 'created_at' => $this->ago(1)]);
        TicketMessage::create(['ticket_id' => 3, 'sender_id' => 3, 'sender_role' => 'customer', 'body' => 'می‌خواهم برای دفتر کارم هم یک آدرس ثبت کنم.', 'created_at' => $this->ago(12)]);
        TicketMessage::create(['ticket_id' => 3, 'sender_id' => 1, 'sender_role' => 'admin', 'body' => 'از بخش «پروفایل ← آدرس‌ها» می‌توانید آدرس جدید اضافه کنید. تیکت بسته شد.', 'created_at' => $this->ago(11)]);

        /* ----------------------------------------------------- notifications */
        Notification::create(['user_id' => 2, 'type' => 'request_accepted', 'title' => 'درخواست شما پذیرفته شد', 'body' => 'استاد حسین نجفی درخواست «نصب اسپلیت ۱۸ هزار» را پذیرفت.', 'link' => '/panel/requests/1002', 'read' => true, 'created_at' => $this->ago(4)]);
        Notification::create(['user_id' => 3, 'type' => 'awaiting_terms', 'title' => 'استادکار پیدا شد — تایید و پرداخت', 'body' => 'برای دیدن اطلاعات استادکار «تعمیر آبگرمکن»، قوانین را بپذیرید و هزینه را پرداخت کنید.', 'link' => '/panel/requests/1003', 'read' => false, 'created_at' => $this->ago(1)]);
        Notification::create(['user_id' => 5, 'type' => 'new_request', 'title' => 'درخواست جدید در حوزه تخصص شما', 'body' => 'تعمیر پمپ آب — گنبد کاووس — بودجه ۱٬۲۰۰٬۰۰۰ تومان', 'link' => '/tech/available', 'read' => false, 'created_at' => $this->ago(0.4)]);
    }
}
