# Edit Your Portfolio

Open your live site's address with `editor/` at the end, such as `https://USERNAME.github.io/portfolio/editor/`. If you just received a ZIP, start with [Set Up Your Portfolio](SETUP.md).

**Your draft lives in one browser tab.** Preview as often as you like. Reloading or closing the tab discards unpublished changes. Keep your original files and a separate copy of longer text.

## Add Your First Piece

Think of **Media** as your library and each page as a selection from it. You can put one work on several pages without uploading it twice.

1. Select **Artwork** under the list of pages, then **Add Media**. Pick an existing item or click **Add Media** inside the selector to create one.
2. Choose **Upload File** and select an image. Give it a title, such as *After the Rain*. For **Alt Text**, describe what someone would miss without seeing it, such as “A cyclist crosses a wet street reflected in a shop window.” Add a date and description if useful.
3. Click **Add Media**. Starting from a page places the new item there automatically. Starting from **Media** adds it to the library only.
4. On the page, choose **Edit** on the item to set its category and medium, such as *Watercolor on paper*. Choose **Apply Changes**. If you need a new category, use **Add Category** on the page first.
5. Open **Preview**, try the category filter, and open the full image. Close Preview to keep editing. When ready, [publish your changes](SETUP.md#6-publish-your-first-edit).

To add a recording, start on **Music** and choose an audio file. Edit the track to pick **Cover Artwork**, or leave it blank for a numbered cover. Visitors can keep listening as they change pages or open details.

## Choose Files or Links

The editor accepts nonempty uploads up to **50 MB per file**. Export a supported format from the original app. Changing the filename extension alone won't convert the file.

| Upload | What visitors see |
| --- | --- |
| JPG, JPEG, PNG, WebP | A gallery tile and a larger view. The editor saves WebP with the longest side capped at 2,560 pixels. |
| GIF, static SVG | Animated images and icons keep their formats. Look under **Animations** or **Icons** in the library. |
| MP3, WAV, M4A, OGG, FLAC | A playable track. The player reads the duration from the recording. |
| MP4, MOV, WebM, M4V | A video in the gallery viewer. Choose a cover image for the thumbnail. |
| PDF, TXT, MD | A download link. Only an uploaded PDF can serve as the profile résumé. |

Test playback on a phone as well as a computer. Some browsers accept a file but can't play its audio or video encoding.

For a hosted file, choose **Use Link** and paste a public HTTPS URL. Use **Auto-detect** or choose the type if the address has no clear extension. Use **File or Link** for an ordinary web page. Links depend on the original host staying online.

For Google Drive, share the individual file as **Anyone with the link → Viewer** and test it while signed out. Drive files can open in an embedded viewer. For the music player, upload audio or use a direct audio URL. Avoid private or expiring links.

## Update Your Profile

Open **Settings → Profile**. Fill in **Full Name**, **About Me**, and a public **Email**. Leave optional fields blank to hide them. Check any phone number, social username, or profile URL in Preview.

- **Change Photo** selects a library image. **Site Logo** uses an SVG icon.
- Under **Resume**, use **Select File** to choose or upload a PDF. **Clear resume** hides the download button. Check the document itself for private details before publishing.

## Organize Pages and Navigation

Open **Settings → Pages** to create a page with **Add Page**, reorder pages, or edit their settings. Select a page by name in the sidebar to manage its content.

| To change | Use |
| --- | --- |
| Where visitors start and where the logo leads | Choose **Home Page**. The selected page comes first in Preview and when published. |
| Navigation on desktop and mobile | Toggle **Menu Bar** and set **Page Title**. Renaming keeps the existing link, such as `#artwork`. |
| The heading and introduction | Edit **Section Title**, **Show Icon**, and **Section Description**. The section title can differ from the menu label. |
| Cards on the landing page | Under **Display Pages**, use **Link Page**, choose pages, then **Link Pages**. Set **Show on Home Page**, a card title, and an optional cover. Unlinking a card keeps the page. |
| The order visitors see | On a content page, set both time and name sorting to **None**, clear filters, then use the move buttons. Editor sorting alone changes only your view. |

Categories belong to a single page. Removing one leaves its works on the page without that category. A work's title, file, description, and cover are shared wherever that library item appears.

## Replace or Remove Work

Choose the action based on where the change should appear.

- **Replace a file** by adding the new version to Media, assigning it to the right pages and covers, then removing the old entry once you have checked Preview.
- **Remove from Page** takes the item off just that page. It stays in Media.
- **Delete Media** removes the entry from all pages and clears its cover uses. Replace any active profile photo, logo, or page icon first. Clear or replace a selected résumé first.

**Hidden and unassigned files can still be public.** Publishing includes unassigned library uploads. Removing a published item leaves its file in the repository and potentially accessible by direct URL. If you publish private information accidentally, get help removing the file and reviewing repository history right away.

## Find the Project Files

For everyday edits, use the browser editor. For a local preview, open [the public page](../site/index.html) or [the editor](../site/editor/index.html) from the extracted folder. Local previews can't publish.

| Path | Purpose |
| --- | --- |
| [site/catalog.js](../site/catalog.js) | Profile, pages, categories, and library entries. Pages refer to items by ID. Copying a file into a folder alone won't display it. |
| [site/assets/uploaded/](../site/assets/uploaded/) | Published files grouped into images, animations, icons, audio, videos, and other files. Linked media stays on its host. |
| [site/index.html](../site/index.html), [portfolio.js](../site/portfolio.js), [style.css](../site/style.css) | Public layout, interactions, and responsive styling. [theme.css](../site/theme.css) is shared with the editor. |
| [site/editor/](../site/editor/) | Editing, preview, and GitHub publishing controls. |
| [Pages workflow](../.github/workflows/pages.yml) | Checks changes on `main` and publishes the contents of `site/`. |

After publishing, check the public link in a separate tab. Try the menu, gallery, player, and downloads. If the old version is still visible, [check the deployment](SETUP.md#if-something-goes-wrong).
