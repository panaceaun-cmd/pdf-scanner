# Материалы для Google Play

## Идентификаторы и поля PWABuilder (https://www.pwabuilder.com/)
- Адрес сайта: `https://panaceaun-cmd.github.io/pdf-scanner/`
- Package ID: `com.panaceauniversal.pdfscanner`
- App name: `Super PDF Scanner Panacea`; Short name: `Super PDF Scanner`
- Version: `1.0.0`, version code: `1`
- Start URL: `/pdf-scanner/index.html` (scope `/pdf-scanner/`); Display: standalone
- Signing key: **Create new**. Пароль и файл `.keystore` сохранить минимум в двух местах (без них приложение нельзя обновить).

## assetlinks.json (в КОРНЕ домена: https://github.com/panaceaun-cmd/panaceaun-cmd.github.io/tree/main/.well-known — добавить объект сканера в существующий массив, остальные записи не трогать)
```json
[{"relation":["delegate_permission/common.handle_all_urls"],"target":{"namespace":"android_app","package_name":"com.panaceauniversal.pdfscanner","sha256_cert_fingerprints":["ОТПЕЧАТОК_ИЗ_PWABUILDER","ОТПЕЧАТОК_ИЗ_PLAY_CONSOLE"]}}]
```
Второй отпечаток: Play Console → Test and release → App integrity → App signing. Проверка: https://panaceaun-cmd.github.io/.well-known/assetlinks.json

## Карточка приложения
- Иконка: `play-store-icon-512.png`; графика: `feature-graphic-1024x500.png`; скриншоты (минимум 2) владелец снимает на телефоне в установленном приложении.
- Политика конфиденциальности: `https://panaceaun-cmd.github.io/pdf-scanner/privacy.html`
- Категория: Продуктивность. Цена: бесплатно. Реклама: нет. Вход не нужен.
- Безопасность данных: данные не собираются и не передаются; файлы остаются на устройстве.

Краткое описание (78 знаков из 80):
```
Сканер документов и редактор PDF: автоснимок, фильтры, подпись. Без интернета.
```
Полное описание:
```
Super PDF Scanner Panacea сканирует документы камерой телефона и редактирует PDF. Всё работает без интернета.

СКАНИРОВАНИЕ
• Автоснимок: приложение само находит лист, ждёт, пока вы выровняете телефон, и снимает
• Выпрямление: лист получается ровным, в пропорциях A4, как будто снят строго сверху
• Обработка как у настоящего скана: белая бумага, чёткий текст, без теней
• Фильтры: Авто, Оригинал, Цвет, Серый, Ч/Б
• Предупреждение, если вы снимаете страницу, которая уже есть
• Распознавание текста на русском, английском и испанском: текст и таблицы остаются на своих местах, правка и поиск по документам

РЕДАКТОР PDF
• Просмотр с зумом, выделение, рисунок, надписи, подпись, закраска
• Поворот, удаление, перестановка и объединение страниц, сохранение выбранных страниц

ДРУГОЕ
• Импорт PDF, Word (.docx), Excel, CSV, TXT и картинок
• Сканер QR-кодов
• Папки в приложении, сохранение в PDF и JPG, отправка в мессенджеры и на Google Диск

Фото, документы и подписи остаются на вашем устройстве. Рекламы и сбора данных нет.
```

## Консоль Google Play (https://play.google.com/console)
1. Create app → имя, язык, App, Free. 2. Загрузить `.aab` в Closed testing → Create new release. 3. Список тестеров (Gmail). 4. Заполнить Data safety, рейтинг контента, целевую аудиторию. 5. После теста: Apply for production.
Правила закрытого теста для личных аккаунтов (12 тестеров, 14 дней) проверять по https://support.google.com/googleplay/android-developer/answer/14151465
