# Media files

Every image and video used on the website lives in this folder.

| Folder | What goes here | Where it is used |
|---|---|---|
| `images/` | `logo.png` (site logo + browser tab icon), `logo.svg` (spare vector copy) | Header, footer and intro splash on every page |
| `images/founders/` | Founder photos (portrait, about 4:5) | Founders' note in `index.html` — replace each `.founder-photo` box with `<img class="founder-photo" src="assets/images/founders/name.jpg" alt="Name">` |
| `images/backers/` | Backer / investor photos (square) | `BACKERS` list in `js/home.js` — add `photo: 'assets/images/backers/name.jpg'` |
| `images/companies/` | Company logos (SVG or transparent PNG) | `COMPANIES` list in `js/home.js` — add `logo: 'assets/images/companies/name.svg'`. Only use logos you have permission to show. |
| `images/programs/` | Program card thumbnails (about 16:10) | `backend/data/courses.json` — add `"thumbnail": "assets/images/programs/name.jpg"` to a program |
| `videos/` | Program intro videos (MP4) | `backend/data/courses.json` — add `"video": "assets/videos/name.mp4"` to a program (YouTube/Vimeo embed links also work) |

Tips:
- Use lowercase file names with hyphens, e.g. `ai-product-management.jpg`.
- Keep images under ~300 KB and videos short and compressed so pages load quickly.

The animated "Nfskills way" visual and the particle headings are drawn by code
(`js/motion.js`), so they have no files here.
