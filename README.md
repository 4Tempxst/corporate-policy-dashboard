# Corporate Policy Dashboard

Policy dashboard for the Emtek Group HR team. Plain HTML, CSS and JavaScript: nothing to install and no build step.

## Setup

```powershell
git clone https://github.com/4Tempxst/corporate-policy-dashboard.git
cd corporate-policy-dashboard
```

Then either double-click `index.html`, or serve it locally (needs Python 3):

```powershell
python -m http.server 5520 --bind 127.0.0.1
```

Open <http://localhost:5520>. Press Ctrl+C to stop the server.

To host it, copy the folder to any static web server and keep its structure.

## Where things live

| File | What it holds |
|---|---|
| `assets/js/data.js` | All policies, regulations and figures. HR edits this file. Text is written as `{ en: "…", id: "…" }`. |
| `assets/js/lang/en.js`, `assets/js/lang/id.js` | Every word on the screens, one file per language. |
| `assets/js/app.js` | How the pages work. |
| `assets/css/styles.css` | The look, with light and dark colours at the top. |

## Pages

- `#overview`: the dashboard.
- `#/register`: every document, with search, filters, sorting and CSV export. Filters stay in the address, so a link opens the same list.
- `#/policy/<ID>`: one document, with its summary, approval steps, history and related documents.

## Languages

The page ships in English and Bahasa Indonesia. The choice is in the top bar and is remembered on the computer. The first visit follows the browser's language.

Translations are built in. Nothing on the page is sent to an outside translation service, so internal policy text stays private.

To add a language:

1. Copy `assets/js/lang/en.js` to a new file, such as `ms.js`, and change `CP_LANG.en` to `CP_LANG.ms`, plus its `_name` and `_locale`.
2. Translate the values. Any key left out falls back to English.
3. Add a `<script>` line for it in `index.html`, next to the other language files.
4. Optionally add `ms: "…"` beside `en` and `id` in `data.js`. Where it is missing, English is shown.

## Appearance

The moon/sun button picks Light, Dark, or Same as computer (the default).
