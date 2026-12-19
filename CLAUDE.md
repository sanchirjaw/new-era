# NeraV2 AI Studio — edunewera.mn

Next.js 16 (App Router) + MongoDB + Bunny Stream. Vercel deploys `main` to production; any other branch gets a preview URL.
Brand and design rules: `DESIGN.md`. Offer facts (price, deadline, visible courses, lesson list on the home page): `lib/site.ts`.

## Хичээл оруулах (lesson upload)

Lessons are added with `scripts/nera.mjs`, which logs in as admin against the live site and uploads videos straight to Bunny Stream.
It needs `.env.local` in the project root (never commit it):

```
NERA_ADMIN_EMAIL=...
NERA_ADMIN_PASSWORD=...
```

Commands:

```bash
node scripts/nera.mjs modules                    # every module and lesson with ids
node scripts/nera.mjs lessons "ChatGPT"          # one module
node scripts/nera.mjs add --module "ChatGPT" --title "Prompt бичих арга" --video "D:\\lessons\\05.mp4" \
     --description "Нэг өгүүлбэр" --notes notes.md [--preview] [--order 5]
node scripts/nera.mjs update <lessonId> [--title ..] [--description ..] [--notes file.md] [--video file.mp4] [--preview true|false] [--order n]
node scripts/nera.mjs module-add --title "Avatar үүсгэх" [--description ".."]
node scripts/nera.mjs delete <lessonId> --yes
```

How to work with the owner (Sanchir) on this:
- Talk to him in Mongolian, briefly.
- Run `modules` first so you use the real module names and the next free order number.
- `--module` matches the module title loosely (`"kino shig"` finds «kino shig video uusgeh»). If two match, ask which.
- Lesson titles and descriptions are in Mongolian Cyrillic. When he gives only a file, propose a title and a one-line description from the file name and ask before uploading.
- `--notes` takes a Markdown file; it shows under the video on the lesson page. Write it when he asks for notes.
- Duration is filled from the video automatically if `ffprobe` is installed.
- Uploads go to the live site immediately. Before `add` or `update --video`, say which file goes into which module under which title and get his yes. Never run `delete` unless he names the lesson.
- After uploading, give him the lesson link the script prints.
- Several videos at once: list the plan (file → module → title → order) in a table first, then upload one by one.
