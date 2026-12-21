# دليل التشغيل والأمان والنسخ الاحتياطي — منصة نبض (Nabd)

## 1. تدقيق متغيرات البيئة (Environment Audit)
لا تضع أي مفاتيح سرية داخل متغيرات تبدأ بـ `VITE_` لأنها تظهر داخل حزمة المتصفح.

| المتغير | النطاق | الغرض |
| --- | --- | --- |
| `PAYMENTS_MODE` | Server only | `demo` للتجربة الآمنة، أو `live` عند تفعيل بوابة دفع حقيقية |
| `PAYMOB_API_KEY` | Server only | مفتاح Paymob (مطلوب فقط في `live`) |
| `PAYMOB_CARD_INTEGRATION_ID` | Server only | معرّف تكامل البطاقات (مطلوب في `live`) |
| `PAYMOB_WALLET_INTEGRATION_ID` | Server only | معرّف تكامل المحافظ مثل اتصالات كاش |
| `PAYMOB_IFRAME_ID` | Server only | معرّف إطار الدفع (مطلوب في `live`) |
| `PAYMOB_HMAC_SECRET` | Server only | سر التحقق من توقيع Webhook (مطلوب في `live` — لا يُقبل أي Webhook بدونه) |
| `ADMIN_EMAIL` | Server only | البريد المصرح له بإدارة الطلبات (`krms31241@gmail.com`) |
| `ALLOWED_ORIGINS` | Server only | نطاقات CORS المسموح لها (مثال: `https://nabd.app,https://www.nabd.app`) |
| `MEDIA_STORAGE_MODE` | Server only | `cloud` في الإنتاج لمنع الكتابة على القرص المحلي |
| `AUDIO_CATALOG_URL` | Server only | رابط HTTPS لملف JSON للكتالوج الصوتي القابل للتحديث |
| `FIREBASE_WEB_API_KEY` | Server only | التحقق من Bearer ID tokens على المسارات المحمية |

## 2. إعداد CORS لمسارات الوسائط (Cloudflare R2 / Cloudinary)
### Cloudflare R2 CORS JSON
```json
[
  {
    "AllowedOrigins": ["https://YOUR-DOMAIN.com", "https://*.vercel.app"],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedHeaders": ["Content-Type", "Authorization"],
    "MaxAgeSeconds": 3600
  }
]
```
### Cloudinary Security Settings
- فعّل Unsigned/Signed Upload Presets مع تقييد الصيغ المسموح بها فقط: `jpg, png, webp, mp4, webm, mp3, wav, ogg, m4a, aac`.
- حد أقصى للملف: `20MB` للفيديو/الصور و `5MB` للصوتيات القصيرة.

## 3. النسخ الاحتياطي والاستعادة لـ Firestore
- نفّذ تصديراً مجدولاً يومياً أو أسبوعياً من Google Cloud Console أو عبر `gcloud`:
```bash
# تصدير نسخة احتياطية
gcloud firestore export gs://YOUR-BACKUP-BUCKET/nabd-$(date +%Y-%m-%d) \
  --database=ai-studio-0fd2d638-093c-4e40-b713-adff23bf0fee

# استعادة نسخة احتياطية
gcloud firestore import gs://YOUR-BACKUP-BUCKET/nabd-YYYY-MM-DD \
  --database=ai-studio-0fd2d638-093c-4e40-b713-adff23bf0fee
```
- **تنبيه**: لا تحذف سجلات `paymentOrders` أو سجل التدقيق المالي (`auditLog`) عند حذف الحساب الشخصي.

## 4. وضع الصيانة السريع (Maintenance Mode)
من داخل **لوحة الإدارة ← اللغة والإعدادات ← وضع الصيانة السريع**:
- **إيقاف شحن العملات مؤقتاً**: يمنع فتح نموذج الشحن ويعرض رسالة الصيانة دون التأثير على تصفح المقاطع أو الأرصدة.
- **إيقاف بدء البث المباشر مؤقتاً**: يمنع إطلاق غرف LIVE جديدة أثناء التحديثات أو الطوارئ.
- راقب تبويب **نظرة عامة ← سجل أخطاء الواجهة** للتأكد من خلو التطبيق من الأخطاء بعد أي نشر.

## 5. الحماية من إساءة الاستخدام (Rate Limiting & Rules)
- المسارات الحساسة (`/api/payments/checkout`, `/api/payments/payout`, `/api/media/upload`, `/api/payments/paymob-webhook`) محمية بمحدّد معدل طلبات (Sliding-Window Rate Limit) ورؤوس أمان (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `ALLOWED_ORIGINS`).
- قواعد `firestore.rules` تمنع إنشاء طلبات دفع بحالة `completed` من العميل وتفرض مراجعة الإدارة لحالات `pending_review` و `pending_payout` و `approved` و `paid`.
- لفحص القواعد محلياً: `npm run lint:rules`.

## 6. النشر على Vercel
1. تأكد من تشغيل `npm run build` بدون أخطاء.
2. اضبط متغيرات البيئة أعلاه داخل إعدادات مشروع Vercel (مع إبقاء `PAYMENTS_MODE="demo"` حتى تجهيز حساب Paymob و `PAYMOB_HMAC_SECRET`).
3. اربط `firebase-applet-config.json` أو متغيرات Firebase العامة بدون وضع أي `ADMIN` أو `HMAC` داخل `VITE_`.
