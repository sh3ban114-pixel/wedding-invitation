# دعوة زواج

موقع ثابت (HTML وCSS وJavaScript) يعمل على GitHub Pages مباشرة، بدون تثبيت أو بناء.

## 1. النشر على GitHub

1. أنشئ مستودعًا جديدًا في GitHub (في الحساب المجاني يلزم أن يكون **Public** لتشغيل Pages).
2. اختر **Add file ← Upload files** واسحب **محتويات** هذا المجلد، لا المجلد نفسه، ثم **Commit changes**.
3. من **Settings ← Pages** اختر **Deploy from a branch**، ثم الفرع `main` والمجلد `/ (root)`، ثم **Save**.
4. بعد دقائق يظهر رابطك: `https://USERNAME.github.io/REPO/`

رابط صورة المعاينة في واتساب مكتوب في أعلى `index.html`؛ عدّله إذا غيّرت اسم المستودع أو الحساب.

## 2. قاعدة البيانات (Supabase)

1. أنشئ مشروعًا في Supabase، ثم شغّل `backend/schema.sql` كاملًا في **SQL Editor**.
2. من **Authentication ← Users ← Add user** أنشئ حساب العريس: في خانة البريد اكتب اسم الدخول متبوعًا بـ `@groom.invalid` (مثل `ramadan@groom.invalid`)، وكلمة مرور قوية، مع تفعيل **Auto confirm**. يدخل العريس بالاسم وحده: `ramadan`.
3. أعطه صلاحية اللوحة من **SQL Editor**:
   ```sql
   insert into public.grooms (user_id) select id from auth.users where email = 'ramadan@groom.invalid';
   ```
4. ضع رابط المشروع والمفتاح العام (publishable) في `js/config.js`.

لا تضع المفتاح السري (`secret` أو `service_role`) ولا أي كلمة مرور في المستودع.

## 3. الذكرى بعد الزواج

1. من لوحة العريس: **حفظ الردود كذكرى ← إنشاء ملف الذكرى**. ينزل ملف `data.json` ويظهر رقم سري من 12 رقمًا، فاحفظه.
2. ارفع `data.json` إلى مجلد `memories` في المستودع.
3. يفتح العريس `/memories/` ويكتب الرقم فقط، حتى لو أُوقف مشروع Supabase.

الملف مشفّر فلا يضر أن يكون المستودع عامًا، لكن من يملك الرقم يقرأ كل الردود. إذا ضاع الرقم فأنشئ ملفًا جديدًا ما دامت الردود في Supabase، ولا تحذف المشروع قبل التأكد من فتح الذكرى.

## التعديل

| ماذا | أين |
|---|---|
| التاريخ والقاعة والخريطة والعد التنازلي والبرنامج | `js/config.js`، والأفضل من لوحة العريس |
| الصور والخطوط والموسيقى | `assets/` |
| الألوان والحركات | `css/style.css` |
| لوحة العريس | `groom/index.html` |

تفاصيل الحفل المحفوظة في Supabase لها الأولوية على `js/config.js`.
