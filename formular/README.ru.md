# Formular — универсальная кузница содержимого

**[English](README.md)** · **[Русский](README.ru.md)**

**Formular** — веб-приложение для перевода документов из формата в формат. Оно живёт подпроектом внутри общей платформы (через Hugging Face Spaces), берёт системные движки и маршрут на основе Дейкстры, чтобы соединять промежуточные форматы и само доводить «что угодно во что угодно».

## Какие превращения есть

Формат определяется по содержимому файла (magic bytes), а не по расширению. Пользователю предлагаются только те цели, которые для этого содержимого допустимы.

| Что распознано | Куда можно | Чем |
| :--- | :--- | :--- |
| **DOCX** / **DOC** | `PDF`, `HTML`, `TXT`, `MD` | LibreOffice, Pandoc |
| **PPTX** | `PDF` | LibreOffice |
| **PDF** | `HTML`, `TXT`, `MD` | PyMuPDF, Pandoc |
| **HTML** | `PDF`, `MD`, `TXT` | печать Chromium (локально), LibreOffice, Pandoc |
| **Markdown (MD)** | `PDF`, `HTML`, `TXT` | печать Chromium (локально), LibreOffice, Pandoc |
| **TXT** | `PDF`, `HTML`, `MD` | LibreOffice, Pandoc |
| **RTF** | `PDF`, `HTML`, `TXT`, `MD` | LibreOffice, Pandoc |
| **ODT** | `PDF`, `HTML`, `TXT`, `MD` | LibreOffice, Pandoc |
| **EPUB** / **DJVU** | `PDF`, `HTML`, `TXT`, `MD` | Pandoc, DjVuLibre |
| **Данные (JSON, YAML, TOML, XML)** | `JSON`, `YAML`, `TOML`, `XML`, `PDF`, `HTML`, `TXT`, `MD` | PyYAML, toml, xmltodict |
| **Картинки (JPG, PNG, WEBP, SVG)** | `JPG`, `PNG`, `WEBP`, `PDF` | Pillow, CairoSVG |
| **Медиа (MP4, MP3, WAV, GIF, WEBM)** | `MP4`, `WEBM`, `MP3`, `WAV`, `GIF` | FFmpeg |
| **Таблицы (CSV, XLSX)** | `CSV`, `PDF` | Pandas, LibreOffice |
| **Архивы (ZIP, RAR, 7Z, TAR, GZ)** | `ZIP`, `7Z`, `TAR`, `GZ` | p7zip-full |

## API

Живой HTTP API — REST под `/formular/api`. `GET /formular/api` возвращает пределы размера и карту маршрутов.

| Метод | Путь | Роль |
|---|---|---|
| `POST` | `/formular/api/uploads` | Открыть загрузку частями. JSON `{"filename","size"}` |
| `PUT` | `/formular/api/uploads/{id}/{index}` | Записать один сырой кусок |
| `POST` | `/formular/api/uploads/{id}/complete` | Собрать куски в ту же запись файла, что и `POST /files` |
| `POST` | `/formular/api/files` | Загрузить один или несколько файлов (поле `files` в `multipart`). `201` с id, распознанным форматом и допустимыми целями |
| `GET` | `/formular/api/files/{id}` | Метаданные загруженного файла |
| `POST` | `/formular/api/files/{id}/conversions` | Конвертировать. JSON `{"to":"mp3"}`, по желанию `audio`, `video`, `ffmpeg`, `merge_id`, `merge_loop`. В ответе — готовый файл |
| `GET` | `/formular/api/voices` | Голоса озвучки |
| `GET` | `/formular/api/voices?sample={id}` | Короткий WAV этого голоса, в том же списке голосов |

На публичном Space один запрос не больше 128 МиБ. Файл крупнее режется на куски по 32 МиБ и собирается до 3 ГиБ (`max_stored_bytes`). Готовый результат всё равно не больше 128 МиБ. Ответ `413` называет оба размера, например `clip.mp4 is 200.0 MiB. The maximum is 128.0 MiB.`

`POST /formular/api/upload` и `POST /formular/api/convert` — те же две операции в том виде, в каком их уже шлёт страница. Страница продолжает ими пользоваться.

Заметки о будущем API рабочего пространства лежат в [`docs/05-api.md`](docs/05-api.md). Этот будущий вид сервер сегодня не реализует.

## Задуманная переработка

Переработка (общее рабочее пространство, фоновые задачи, публичный API, операции AI) описана в [`docs/README.md`](docs/README.md). Русская копия — [`docs/README.ru.md`](docs/README.ru.md). Агентам лучше начать с [`AGENTS.md`](AGENTS.md). Распознавание речи и озвучка уже есть в текущем интерфейсе.

## Стек

- **Сервер:** FastAPI, Python 3.14, Docker (Debian Slim)
- **Движки:** LibreOffice (headless), Pandoc, PyMuPDF, FFmpeg, DjvuLibre, xmltodict
- **Интерфейс:** обычный JavaScript и CSS3. Есть лассо, предел пачки и перетаскивание нескольких файлов. Страница рассчитана на высоту 100vh.
