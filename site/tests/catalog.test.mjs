import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const site = new URL("../", import.meta.url);
const read = file => readFileSync(new URL(file, site), "utf8");
const portfolio = runInNewContext(read("catalog.js") + "\nportfolio");
const { socialNetworks, socialLinks, phoneLink } = runInNewContext(read("contacts.js") +
  "\n({socialNetworks, socialLinks, phoneLink})", {URL});
const { mediaGroup, replaceMediaFile, mediaFilePath, mediaFileName, mediaDownloadName, mediaType, matchesFormat, mediaAccept, pageMedia, pageMediaView, libraryItems, removeMedia, isResumeFile,
  removePageCategory, mediaUsage, linkedMedia, driveFile, isMediaLink } = runInNewContext(read("media.js") +
  "\n({mediaGroup,replaceMediaFile,mediaFilePath,mediaFileName,mediaDownloadName,mediaType,matchesFormat,mediaAccept,pageMedia,pageMediaView,libraryItems,removeMedia,isResumeFile,removePageCategory,mediaUsage,linkedMedia,driveFile,isMediaLink})", {TextDecoder, URL});
const byId = new Map(portfolio.media.map(item => [item.id, item]));

function checkFile(file) {
  assert.ok(file && !file.startsWith("/"), "Expected a site-relative file name");
  const url = new URL(file, site);
  assert.ok(url.href.startsWith(site.href), file + " must be inside site/");
  const stat = statSync(url);
  assert.ok(stat.isFile() && stat.size, file + " is missing or empty");
  return url;
}

test("downloads use the original base name and the stored media format", () => {
  assert.equal(mediaDownloadName({path: "images/abc.webp", fileName: "Study.v2.PNG"}), "Study.v2.webp");
  assert.equal(mediaDownloadName({path: "audio/abc.mp3", fileName: "My Track.mp3"}), "My Track.mp3");
  assert.equal(mediaDownloadName({path: "icons/home.svg"}), "home.svg");
});

test("both pages and their styles resolve local resources under the project path", () => {
  for (const base of ["", "editor/"]) {
    for (const [, file] of read(base + "index.html").matchAll(/(?:src|href)="([^"#]+)"/g)) {
      if (!file.startsWith("https://")) checkFile(base + file);
    }
  }
  for (const [, file] of read("theme.css").matchAll(/url\("([^"]+)"\)/g)) checkFile(file);
  assert.ok(portfolio.name.trim() && portfolio.about.trim());
  assert.equal(byId.get(portfolio.photo)?.type, "image");
  if (portfolio.resume) assert.ok(isResumeFile(byId.get(portfolio.resume)));
  assert.equal(mediaGroup(byId.get(portfolio.logo)), "icon");
  checkFile("assets/core/icons/file-types/audio-file.svg");
  checkFile("assets/core/icons/other/page.svg");
  assert.match(portfolio.email, /^[^\s@:?]+@[^\s@:?]+\.[^\s@:?]+$/);
  assert.throws(() => checkFile("../README.md"));
});

test("the Now Playing strip matches the source GIF's frames, proportions and timing", () => {
  const gif = readFileSync(checkFile("assets/core/animations/music-playing.gif"));
  const strip = readFileSync(checkFile("assets/core/animations/music-playing-frames.png"));
  const css = read("style.css");
  const count = Number(css.match(/--frames:\s*(\d+)/)[1]);
  const delay = Number(css.match(/--frame-time:\s*(\d+)ms/)[1]);
  // Each GIF graphic control extension stores its delay in hundredths of a second.
  const frames = gif.toString("latin1").split("\x21\xf9\x04").slice(1);
  assert.equal(frames.length, count);
  for (const frame of frames) {
    assert.equal(Buffer.from(frame, "latin1").readUInt16LE(1) * 10, delay);
  }
  const frameHeight = strip.readUInt32BE(20) / count;
  assert.equal(strip.readUInt32BE(16) / frameHeight, gif.readUInt16LE(6) / gif.readUInt16LE(8));
});

test("contact fields use the supplied icons and count only linked social profiles", () => {
  const contact = {email: "student@example.org", phone: "+1 (555) 010-1234"};
  assert.equal(phoneLink(contact.phone), "tel:+15550101234");
  assert.equal(phoneLink("not a number"), null);
  assert.equal(socialLinks(contact).length, 0);
  contact.github = "https://github.com/student-name/?ref=share";
  const [github] = socialLinks(contact);
  assert.equal(github.username, "student-name");
  assert.equal(github.href, "https://github.com/student-name");
  Object.assign(contact, {linkedin: "student", facebook: "student.name", instagram: "@student_art",
    tiktok: "https://www.tiktok.com/@student", x: "twitter.com/student"});
  const links = socialLinks(contact);
  assert.deepEqual(Array.from(links, link => link.href), [
    "https://linkedin.com/in/student", "https://github.com/student-name", "https://facebook.com/student.name",
    "https://instagram.com/student_art", "https://tiktok.com/@student", "https://x.com/student",
  ]);
  for (const {icon} of links) checkFile("assets/core/icons/contact/" + icon + ".svg");
  for (const key of Object.keys(socialNetworks)) {
    if (portfolio[key]) assert.equal(socialLinks({[key]: portfolio[key]}).length, 1);
  }
  assert.equal(socialLinks({github: "https://github.com.example.org/name", x: "javascript:alert(1)",
    instagram: " ", tiktok: "https://www.tiktok.com/@someone/video/123"}).length, 0);
});

test("pages have independent categories, valid placements and stable routes", () => {
  assert.ok(portfolio.pages.length);
  assert.equal(new Set(portfolio.pages.map(page => page.id)).size, portfolio.pages.length);
  for (const page of portfolio.pages) {
    assert.match(page.id, /^[a-z][a-z0-9-]*$/);
    assert.ok(!["profile", "pages", "media"].includes(page.id));
    assert.ok(page.title.trim() && page.description.trim());
    if (page.sectionTitle !== undefined) assert.ok(page.sectionTitle.trim());
    if (page.showIcon !== undefined) assert.equal(typeof page.showIcon, "boolean");
    if (page.homeTitle !== undefined) assert.ok(page.homeTitle.trim());
    if (page.showOnHome !== undefined) assert.equal(typeof page.showOnHome, "boolean");
    if (page.cover !== undefined) assert.equal(mediaGroup(byId.get(page.cover)), "image");
    assert.equal(typeof page.inHeader, "boolean");
    if (page.icon !== "") assert.equal(mediaGroup(byId.get(page.icon)), "icon");
    assert.ok(!("template" in page));
    for (const [key, category] of Object.entries(page.categories)) {
      assert.ok(key && category.title.trim());
      assert.equal(typeof category.description, "string");
      assert.ok(!("medium" in category));
    }
    assert.equal(new Set(page.items.map(item => item.id)).size, page.items.length);
    for (const ref of page.items) {
      assert.ok(byId.has(ref.id));
      if (ref.category) assert.ok(Object.hasOwn(page.categories, ref.category));
    }
  }
});

test("linked media accepts public HTTPS formats and preserves Drive sharing keys", () => {
  const root = "https://drive.google.com/";
  for (const path of ["file/d/abc-12/view?usp=sharing&", "open?id=abc-12&", "file/u/0/d/abc-12/preview?"]) {
    const source = root + path + "resourcekey=key_1";
    const work = linkedMedia(source);
    assert.equal(work.path, source);
    assert.equal(work.type, "other");
    assert.equal(driveFile(source).preview, root + "file/d/abc-12/preview?resourcekey=key_1");
    assert.match(driveFile(source).thumbnail, /id=abc-12.*resourcekey=key_1/);
    assert.equal(linkedMedia(source, "video").type, "video");
    assert.throws(() => linkedMedia(source, "audio"), /File or Link/);
  }
  assert.equal(driveFile("https://drive.google.com.example.org/file/d/abc/view"), undefined);
  assert.equal(driveFile(root + "drive/folders/abc"), undefined);
  assert.equal(mediaGroup(linkedMedia("https://example.org/test.gif?size=1")), "animated");
  assert.equal(linkedMedia("https://example.org/movie.MP4?quality=high").type, "video");
  assert.equal(linkedMedia("https://example.org/song", "audio").type, "audio");
  assert.equal(linkedMedia("https://example.org/file.pdf").type, "other");
  for (const path of ["javascript:alert(1)", "data:text/html,x", "//example.org", "http://example.org", "https://user@example.org", "bad"]) {
    assert.throws(() => linkedMedia(path), /HTTPS/);
  }
});

test("library entries have unique IDs, correct paths, valid covers and consistent file metadata", () => {
  assert.equal(byId.size, portfolio.media.length);
  const files = new Map();
  for (const work of portfolio.media) {
    assert.ok(work.id && work.title.trim());
    if (isMediaLink(work.path)) {
      assert.equal(linkedMedia(work.path, work.type).path, work.path);
    } else {
      assert.equal(mediaType(work.path), work.type);
      const metadata = [work.fileName, work.fileModifiedAt, work.uploadedAt];
      if (files.has(work.path)) assert.deepEqual(files.get(work.path), metadata);
      files.set(work.path, metadata);
      if (work.path !== "assets/core/icons/other/logo.svg") {
        assert.equal(work.path, mediaFilePath(work.type, work.path.split("/").pop()));
      }
      assert.ok(matchesFormat(work.path, readFileSync(checkFile(work.path))), work.path);
    }
    if (work.type === "image") assert.ok(work.alt.trim());
    assert.ok(!("position" in work) && !("zoom" in work), work.title);
    if (work.cover) assert.equal(byId.get(work.cover)?.type, "image");
    for (const date of [work.uploadedAt, work.fileModifiedAt]) {
      if (date !== undefined) assert.equal(new Date(date).toISOString(), date);
    }
    if (work.fileName !== undefined) assert.ok(work.fileName && !/[\\/]/.test(work.fileName));
    if (work.description !== undefined) assert.ok(work.description.trim());
    if (work.date !== undefined) assert.ok(typeof work.date === "string" && work.date.trim());
    assert.ok(!("category" in work));
  }
});

test("Other filters documents and keeps them out of image selectors", () => {
  assert.equal(mediaAccept(undefined, "other"), ".txt,.md,.pdf");
  assert.equal(mediaAccept("image", "other"), "");
  const docs = ["Read Me.TXT", "notes.md", "report.pdf"].map(name => {
    const type = mediaType(name);
    assert.equal(type, "other");
    assert.ok(mediaAccept().includes("." + name.split(".").pop().toLowerCase()));
    const path = mediaFilePath(type, name);
    assert.equal(path, "assets/uploaded/other/" + name);
    return {type, path, title: name};
  });
  assert.deepEqual(libraryItems([...docs, {type: "audio"}], "other"), docs);
  for (const file of ["notes.txt", "notes.md"]) {
    assert.ok(matchesFormat(file, Buffer.from("# Text " + "a".repeat(120) + "🎨")));
    assert.equal(matchesFormat(file, Buffer.from([0xff, 0xfe])), false);
    assert.equal(matchesFormat(file, Buffer.from("abc\0xyz")), false);
    assert.equal(matchesFormat(file, Buffer.from("%PDF-1.7")), false);
  }
});

test("allowed formats validate container signatures and reject mismatches", () => {
  const samples = {
    pdf: "%PDF-1.7",
    jpg: "\xff\xd8\xff", jpeg: "\xff\xd8\xff", png: "\x89PNG\r\n\x1a\n", webp: "RIFF....WEBP",
    gif: "GIF89a", svg: '<?xml version="1.0"?>\n<!-- icon -->\n<svg xmlns="http://www.w3.org/2000/svg"/>',
    mp3: "ID3", wav: "RIFF....WAVE", ogg: "OggS", flac: "fLaC", m4a: "....ftypM4A ",
    mp4: "....ftypisom", m4v: "....ftypM4V ", mov: "....wide", webm: "\x1a\x45\xdf\xa3....webm",
  };
  for (const [extension, sample] of Object.entries(samples)) {
    const name = "upload." + extension.toUpperCase();
    assert.ok(mediaAccept().split(",").includes("." + extension));
    assert.ok(matchesFormat(name, Buffer.from(sample, "latin1")), name);
    assert.equal(matchesFormat(name, Buffer.from("invalid bytes")), false);
  }
  assert.equal(mediaType("bad.exe"), undefined);
  assert.equal(matchesFormat("track.mp3", Buffer.from("RIFF....WEBP")), false);
  assert.equal(matchesFormat("work.webp", Buffer.from("ID3")), false);
  assert.ok(matchesFormat("older.gif", Buffer.from("GIF87a")));
  assert.equal(matchesFormat("drawing.svg", Buffer.from("<html><svg/></html>")), false);
});

test("restricted selectors match upload formats and protect page icons", () => {
  assert.equal(mediaAccept(undefined, "icon"), ".svg");
  assert.equal(mediaAccept(undefined, "animated"), ".gif");
  assert.equal(mediaAccept(undefined, "image"), ".jpg,.jpeg,.png,.webp");
  assert.equal(mediaAccept("image", "audio"), "");
  assert.equal(mediaAccept(undefined, "video"), mediaAccept("video"));
  const catalog = {media: [{id: "logo"}], pages: [
    {title: "Artwork", icon: "logo", items: []},
    {title: "Music", icon: "logo", items: []},
  ]};
  assert.deepEqual(mediaUsage(catalog, "logo").icons, catalog.pages);
  assert.throws(() => removeMedia(catalog, "logo"), /page icon.*Artwork, Music/);
  assert.equal(catalog.media.length, 1);
});

test("only PDFs can be resumes and selected files are protected until cleared", () => {
  const pdf = {id: "resume-file", type: "other", path: "assets/uploaded/other/cv.PDF"};
  const catalog = {resume: pdf.id, media: [pdf], pages: []};
  assert.ok(isResumeFile(pdf));
  assert.equal(isResumeFile(undefined), false);
  assert.equal(isResumeFile({...pdf, path: "cv.pdf.md"}), false);
  assert.equal(isResumeFile({...pdf, type: "image"}), false);
  assert.ok(mediaUsage(catalog, pdf.id).resume);
  assert.throws(() => removeMedia(catalog, pdf.id), /resume/);
  catalog.resume = "";
  assert.equal(mediaUsage(catalog, pdf.id).resume, false);
  assert.equal(catalog.media.length, 1);
  removeMedia(catalog, pdf.id);
  assert.equal(catalog.media.length, 0);
});

test("a logo stays in the library until a replacement is chosen", () => {
  const catalog = {logo: "custom", media: [{id: "custom"}], pages: []};
  assert.equal(mediaUsage(catalog, "custom").logo, true);
  assert.throws(() => removeMedia(catalog, "custom"), /site logo/);
  catalog.logo = "Heart";
  assert.equal(mediaUsage(catalog, "custom").logo, false);
  removeMedia(catalog, "custom");
  assert.equal(catalog.media.length, 0);
});

test("replacing a file retains the original entry and rejects a different group", () => {
  const target = {id: "a", type: "image", title: "First", path: "assets/uploaded/images/first.webp", uploadedAt: "old"};
  const source = {id: "b", type: "image", title: "Second", path: "assets/uploaded/images/new.webp", fileName: "new.png"};
  replaceMediaFile(target, source);
  assert.deepEqual(target, {id: "a", type: "image", title: "First", path: source.path, fileName: "new.png"});
  assert.throws(() => replaceMediaFile(target, {...source, path: "assets/uploaded/icons/icon.svg"}), /same media type/);
  assert.equal(target.path, source.path);
});

test("Animations and Icons are separate image filters that respect sorting and replacements", () => {
  const media = ["still.webp", "loop.gif", "logo.SVG", "another.gif"].map(file => ({
    type: "image", path: mediaFilePath("image", file), title: file,
  }));
  assert.deepEqual(media.map(item => item.path), [
    "assets/uploaded/images/still.webp", "assets/uploaded/animations/loop.gif", "assets/uploaded/icons/logo.SVG", "assets/uploaded/animations/another.gif",
  ]);
  for (const item of media) assert.equal(mediaType(item.path), "image");
  assert.ok(mediaAccept("image").includes(".gif"));
  assert.ok(mediaAccept("image").includes(".svg"));
  const names = filter => libraryItems(media, filter, "none", "az").map(item => item.title);
  assert.deepEqual(names("image"), ["still.webp"]);
  assert.deepEqual(names("animated"), ["another.gif", "loop.gif"]);
  assert.deepEqual(names("icon"), ["logo.SVG"]);
  assert.equal(names("").length, 4);
  media[0].path = mediaFilePath("image", "replacement.svg");
  assert.equal(media[0].path, "assets/uploaded/icons/replacement.svg");
  assert.equal(names("image").length, 0);
  assert.equal(names("icon").length, 2);
});

test("page views filter by available types and preserve placements across sorts", () => {
  const media = [
    {id: "z", type: "image", path: "z.webp", title: "Z", uploadedAt: "2026-01-01"},
    {id: "song", type: "audio", path: "song.mp3", title: "Song"},
    {id: "a", type: "image", path: "a.webp", title: "A", uploadedAt: "2026-02-01"},
    {id: "icon", type: "image", path: "icon.svg", title: "Icon"},
  ];
  const byId = new Map(media.map(work => [work.id, work]));
  const page = {
    categories: {featured: {title: "Featured"}, empty: {title: "Empty"}},
    items: [{id: "z"}, {id: "song", category: "featured"}, {id: "a", category: "featured"}, {id: "icon"}],
  };
  const initial = pageMediaView(page, byId);
  assert.deepEqual([...initial.groups], ["image", "audio", "icon"]);
  assert.equal(initial.sorted, false);
  assert.deepEqual(initial.items, media);
  const filtered = pageMediaView(page, byId, {filter: "image"});
  assert.deepEqual(filtered.positions, [0, 2]);
  assert.deepEqual(pageMediaView(page, byId, {category: "featured", name: "az"}).positions, [2, 1]);
  assert.deepEqual(pageMediaView(page, byId, {category: "featured", filter: "audio"}).positions, [1]);
  assert.equal(pageMediaView(page, byId, {category: "empty"}).items.length, 0);
  removePageCategory(page, "featured");
  const reset = pageMediaView(page, byId, {category: "featured", filter: "image"});
  assert.equal(reset.category, "");
  assert.deepEqual(reset.positions, [0, 2]);
  for (const sort of [{time: "newest"}, {name: "az"}, {name: "file-az"}]) {
    const view = pageMediaView(page, byId, {filter: "image", ...sort});
    assert.equal(view.sorted, true);
    assert.deepEqual(view.positions, [2, 0]);
    assert.deepEqual(view.items.map(item => item.id), ["a", "z"]);
  }
  page.items.pop();
  const removed = pageMediaView(page, byId, {filter: "icon"});
  assert.equal(removed.filter, "");
  assert.equal(removed.items.length, 3);
  assert.equal(pageMediaView({items: [], categories: {}}, byId).items.length, 0);
  assert.deepEqual(media.map(item => item.id), ["z", "song", "a", "icon"]);
});

test("time takes precedence over title, with independent filters and stable catalog order", () => {
  const media = [
    { title: "B", type: "image" }, { title: "A", type: "audio" },
    { title: "Z", type: "image", uploadedAt: "2026-01-01" },
    { title: "C", type: "video", uploadedAt: "2026-02-01" },
    { title: "D", type: "image", uploadedAt: "2026-01-01" },
  ];
  const titles = (time, title, type = "") => libraryItems(media, type, time, title).map(item => item.title).join("");
  assert.equal(titles("none", "none"), "BAZCD");
  assert.equal(titles("none", "az"), "ABCDZ");
  assert.equal(titles("none", "za"), "ZDCBA");
  assert.equal(titles("newest", "none"), "CZDBA");
  assert.equal(titles("newest", "az"), "CDZAB");
  assert.equal(titles("newest", "za"), "CZDBA");
  assert.equal(titles("oldest", "none"), "BAZDC");
  assert.equal(titles("oldest", "az"), "ABDZC");
  assert.equal(titles("oldest", "za"), "BAZDC");
  assert.equal(titles("newest", "none", "audio"), "A");
  assert.equal(titles("newest", "az", "image"), "DZB");
  assert.equal(titles("none", "za", "video"), "C");
  assert.equal(media.map(item => item.title).join(""), "BAZCD");
});

test("file sorting uses modification date and original name independently of upload date and title", () => {
  const media = [
    { title: "A", path: "assets/uploaded/images/a.webp", fileName: "Scan 10.png", fileModifiedAt: "2026-01-01", uploadedAt: "2026-03-01" },
    { title: "B", path: "assets/uploaded/images/b.webp", fileName: "Scan 2.png", fileModifiedAt: "2026-01-01", uploadedAt: "2026-02-01" },
    { title: "C", path: "assets/uploaded/audio/demo.mp3", fileModifiedAt: "2026-02-01", uploadedAt: "2026-01-01" },
  ];
  assert.deepEqual(media.map(mediaFileName), ["Scan 10.png", "Scan 2.png", "demo.mp3"]);
  const titles = (time, name) => libraryItems(media, "", time, name).map(item => item.title).join("");
  assert.equal(titles("none", "file-az"), "CBA");
  assert.equal(titles("none", "file-za"), "ABC");
  assert.equal(titles("newest", "file-az"), "ABC");
  assert.equal(titles("file-newest", "none"), "CAB");
  assert.equal(titles("file-newest", "file-az"), "CBA");
  assert.equal(titles("file-oldest", "file-za"), "ABC");
  assert.equal(titles("file-oldest", "za"), "BAC");
});

test("shared items keep independent ordering and categories, and deleting a cover clears references", () => {
  const catalog = {photo: "photo", media: [
    {id: "photo"}, {id: "picture", path: "assets/uploaded/images/old.webp"}, {id: "track", cover: "picture"},
    {id: "video", cover: "picture"},
  ], pages: [
    {categories: {one: {}}, items: [{id: "video"}, {id: "picture", category: "one"}, {id: "track"}]},
    {categories: {two: {}}, items: [{id: "picture", category: "two"}], cover: "picture"},
  ]};
  const [first, second] = catalog.pages;
  const index = new Map(catalog.media.map(work => [work.id, work]));
  index.get("picture").path = "assets/uploaded/images/replacement.webp";
  assert.equal(pageMedia(first, index, "one")[0], pageMedia(second, index, "two")[0]);
  assert.equal(pageMedia(first, index)[1].path, "assets/uploaded/images/replacement.webp");
  removePageCategory(first, "one");
  assert.deepEqual(first.items[1], {id: "picture"});
  assert.equal(second.items[0].category, "two");
  assert.equal(mediaUsage(catalog, "picture").covers.length, 3);
  assert.throws(() => removeMedia(catalog, "photo"), /profile photo/);
  removeMedia(catalog, "picture");
  assert.deepEqual(first.items, [{id: "video"}, {id: "track"}]);
  assert.deepEqual(second.items, []);
  assert.equal(second.cover, undefined);
  assert.equal(mediaUsage(catalog, "picture").covers.length, 0);
});
