# مِرآة | MIRAAH

منصتك تحت المجهر. حلّل | اكتشف | طوّر

ضع رابط موقعك، فتزور مِرآة صفحاته، وتقيسه عبر Google Lighthouse على الجوال وسطح المكتب، وتحلّله بالذكاء الاصطناعي، ثم تكتب لك برومتات جاهزة لإصلاح كل مشكلة.

## مكونات المشروع

- `public/index.html`: واجهة التطبيق كاملة (التقارير والمشاريع تُحفظ في متصفح المستخدم).
- `netlify/edge-functions/fetch.js`: يجلب صفحات الموقع المراد تحليله.
- `netlify/edge-functions/psi.js`: يطلب تقرير Google Lighthouse.
- `netlify/edge-functions/ai.js`: يرسل البيانات ولقطات الشاشة إلى Gemini للتحليل.
- المفاتيح محفوظة في إعدادات Netlify ولا تظهر للزوار.

## الإعداد (مرة واحدة)

### 1. مفتاح Google PageSpeed (مجاني)
1. افتح https://console.cloud.google.com وأنشئ مشروعًا.
2. من «APIs & Services» ← «Library» ابحث عن **PageSpeed Insights API** وفعّله.
3. من «Credentials» ← «Create credentials» ← «API key». انسخ المفتاح.

### 2. مفتاح Gemini (مجاني)
1. افتح https://aistudio.google.com/apikey
2. اضغط «Create API key» وانسخ المفتاح.

### 3. النشر على Netlify
1. ارفع المشروع إلى مستودع GitHub.
2. في Netlify: «Add new site» ← «Import an existing project» ← GitHub ← اختر المستودع ← «Deploy».
3. من «Site configuration» ← «Environment variables» أضف:
   - `PSI_KEY` = مفتاح PageSpeed
   - `GEMINI_KEY` = مفتاح Gemini
   - (اختياري) `GEMINI_MODEL` لتغيير النموذج، والافتراضي `gemini-2.5-flash`
4. من «Deploys» اضغط «Trigger deploy» حتى تُطبَّق المفاتيح.

> ملاحظة: النشر بالسحب والإفلات (Netlify Drop) لا يشغّل دوال الخادم؛ استخدم GitHub.

## حدود يجب معرفتها

- الوظائف التي تتطلب تفاعلًا (إرسال النماذج، تسجيل الدخول، الدفع) لا تُنفَّذ فعليًا؛ تُفحص بنيتها فقط، ويذكر التقرير ذلك.
- المواقع المبنية بالجافاسكربت (React وما شابه): تُقيَّم واجهتها من لقطات Lighthouse، والصفحات الأخرى بلقطات شاشة يرفعها المستخدم.
- الخطة المجانية لـ Gemini وPageSpeed لها حصة يومية تكفي الاستخدام الشخصي.
- التقارير محفوظة في متصفح المستخدم؛ مسح بيانات المتصفح يحذفها.
