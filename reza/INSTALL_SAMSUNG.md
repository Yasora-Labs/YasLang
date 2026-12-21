# نصب روی گوشی Samsung

## راه ۱: بدون کابل

1. فایل `Reza-Etude-Android.apk` (حدود ۱۰۳ مگابایت) را با کابل، Quick Share یا Drive خصوصی خودت به گوشی ببر.
2. در My Files روی آن بزن. اگر پرسید، اجازه‌ی «Install unknown apps» را برای My Files روشن کن (بعد از نصب می‌توانی خاموشش کنی). اگر Auto Blocker جلوی نصب را گرفت: Settings → Security and privacy → Auto Blocker.
3. اپ **Reza Etude** را باز کن و چند دقیقه باز نگه دار تا کارت‌ها بارگذاری شوند (فقط بار اول).

## راه ۲: با کابل، از همین Mac

1. گوشی: Settings → About phone → Software information → هفت بار روی Build number بزن؛ بعد Developer options → USB debugging.
2. کابل را وصل کن و پیام «Allow USB debugging» را قبول کن.

```bash
~/Library/Android/sdk/platform-tools/adb -d install -r ~/Downloads/Reza-Etude-Android/Reza-Etude-Android.apk
```

## نسخه‌ی بعدی و پشتیبان

- نصب دوباره روی نسخه‌ی قبلی (بدون Uninstall) پیشرفتت را نگه می‌دارد.
- Uninstall همه‌ی پیشرفت روی گوشی را پاک می‌کند. قبلش: More → Settings → Data → Download backup.
- برای بردن پیشرفت به جای دیگر، همان فایل پشتیبان را Restore کن. Restore همه‌چیزِ مقصد را جایگزین می‌کند، ادغام نمی‌کند.
