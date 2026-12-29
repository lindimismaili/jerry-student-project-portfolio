"use strict";

// Shared by the editor, public portfolio and catalog checks.
const mediaFormats = {
  image: ["jpg", "jpeg", "png", "webp", "gif", "svg"],
  audio: ["mp3", "wav", "m4a", "ogg", "flac"],
  video: ["mp4", "mov", "webm", "m4v"],
  other: ["txt", "md", "pdf"],
};
const mediaFolders = {
  image: "images", audio: "audio", video: "videos", animated: "animations", icon: "icons",
  other: "other",
};

function isMediaLink(path) {
  return /^https:\/\//i.test(path);
}

// Keep the shared URL intact for opening the original, including any resource key.
function driveFile(path) {
  if (!isMediaLink(path)) return;
  const url = new URL(path);
  if (url.hostname !== "drive.google.com") return;
  const id = url.pathname.match(/^\/file\/(?:u\/\d+\/)?d\/([\w-]+)(?:\/|$)/)?.[1] ||
    (/^\/(open|uc|thumbnail)$/.test(url.pathname) && url.searchParams.get("id"));
  if (!id || !/^[\w-]+$/.test(id)) return;
  const key = url.searchParams.get("resourcekey");
  const query = key ? "resourcekey=" + encodeURIComponent(key) : "";
  return {
    preview: "https://drive.google.com/file/d/" + id + "/preview" + (query ? "?" + query : ""),
    thumbnail: "https://drive.google.com/thumbnail?id=" + id + "&sz=w1200" + (query ? "&" + query : ""),
  };
}

function linkedMedia(value, type = "") {
  const path = value.trim();
  let url;
  try { url = new URL(path); } catch {}
  if (!isMediaLink(path) || !url || url.username || url.password || /[\s\\]/.test(path)) {
    throw new Error("Enter a public HTTPS link without login credentials.");
  }
  const drive = driveFile(url.href);
  const google = ["drive.google.com", "docs.google.com"].includes(url.hostname);
  type ||= google ? "other" : mediaType(url.pathname) || "other";
  if (!Object.hasOwn(mediaFormats, type)) throw new Error("Choose a media type.");
  if (google && (type === "audio" || (!drive && type !== "other"))) {
    throw new Error("Use File or Link for this Google link, or paste a direct media URL.");
  }
  return {path: url.href, type};
}

function mediaPathname(path) {
  return isMediaLink(path) ? new URL(path).pathname : path;
}

// GIFs and SVGs share image fields, covers, and gallery behavior.
function mediaGroup(item) {
  if (item.type === "image") {
    if (/\.gif$/i.test(mediaPathname(item.path))) return "animated";
    if (/\.svg$/i.test(mediaPathname(item.path))) return "icon";
  }
  return item.type;
}

function mediaType(name) {
  if (!name.includes(".")) return;
  const extension = name.toLowerCase().split(".").pop();
  return Object.keys(mediaFormats).find(type => mediaFormats[type].includes(extension));
}

const resumeExtension = ".pdf";
function isResumeFile(work) {
  return work?.type === "other" && !isMediaLink(work.path) && work.path.toLowerCase().endsWith(resumeExtension);
}

function mediaFilePath(type, filename) {
  const group = mediaGroup({type, path: filename});
  return "assets/uploaded/" + mediaFolders[group] + "/" + filename;
}

function mediaAccept(type, group) {
  const extensions = (type ? mediaFormats[type] : Object.values(mediaFormats).flat())
    .filter(ext => !group || mediaGroup({type: mediaType("." + ext), path: "." + ext}) === group);
  return extensions.map(ext => "." + ext).join(",");
}

// Check container signatures independently of the OS-supplied MIME type.
// A valid container can still use a codec the browser cannot play.
function matchesFormat(name, bytes) {
  const text = (start, length) => String.fromCharCode(...bytes.subarray(start, start + length));
  const riff = text(0, 4) === "RIFF";
  const mp4 = text(4, 4) === "ftyp";
  switch (name.toLowerCase().split(".").pop()) {
    case "jpg": case "jpeg": return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    case "png": return text(0, 8) === "\x89PNG\r\n\x1a\n";
    case "webp": return riff && text(8, 4) === "WEBP";
    case "gif": return ["GIF87a", "GIF89a"].includes(text(0, 6));
    case "svg": {
      const source = new TextDecoder().decode(bytes).replace(/<!--[\s\S]*?-->/g, "");
      return /^\s*(?:<\?xml\s[^?]*\?>\s*)?<svg(?:\s|\/?>)/.test(source);
    }
    case "mp3": return text(0, 3) === "ID3" || (bytes[0] === 255 && (bytes[1] & 0xe0) === 0xe0);
    case "wav": return riff && text(8, 4) === "WAVE";
    case "ogg": return text(0, 4) === "OggS";
    case "flac": return text(0, 4) === "fLaC";
    case "webm": return text(0, 4) === "\x1a\x45\xdf\xa3" && text(0, 128).includes("webm");
    case "mov": return mp4 || ["moov", "wide", "mdat"].includes(text(4, 4));
    case "m4a": case "m4v": case "mp4": return mp4;
    case "pdf": return text(0, 5) === "%PDF-";
    case "txt": case "md": {
      if (!bytes.length || bytes.includes(0) || text(0, 5) === "%PDF-") return false;
      try {
        new TextDecoder("utf-8", {fatal: true}).decode(bytes);
        return true;
      } catch {
        return false;
      }
    }
    default: return false;
  }
}

function mediaFileName(item) {
  if (isMediaLink(item.path)) {
    const url = new URL(item.path);
    if (driveFile(item.path)) return "Google Drive";
    return url.hostname + " · " + (url.pathname.split("/").pop() || "Link");
  }
  return item.fileName || item.path.split("/").pop();
}

function mediaDownloadName(item) {
  // An uploaded image can keep its original name in the library after conversion.
  const name = mediaFileName(item);
  return name.replace(/\.[^.]+$/, "") + item.path.slice(item.path.lastIndexOf("."));
}

function libraryItems(media, type, time = "newest", name = "none") {
  const items = media.filter(item => !type || type === mediaGroup(item));
  const dateKey = time.startsWith("file-") ? "fileModifiedAt" : "uploadedAt";
  const timeDirection = time.endsWith("newest") ? -1 : 1;
  const nameDirection = name.endsWith("za") ? -1 : 1;
  const nameOf = name.startsWith("file-") ? mediaFileName : item => item.title;
  const collator = name === "none" ? null : new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
  return items.sort((a, b) => {
    // Undated imports tie for the earliest time. Equal keys retain catalog order.
    if (time !== "none") {
      const order = (a[dateKey] || "").localeCompare(b[dateKey] || "");
      if (order) return order * timeDirection;
    }
    return collator ? collator.compare(nameOf(a), nameOf(b)) * nameDirection : 0;
  });
}

// Page filters are local to the editor. Retain the stored positions for manual moves.
function pageMediaView(page, byId, {filter = "", category = "", time = "none", name = "none"} = {}) {
  const groups = new Set(page.items.map(item => mediaGroup(byId.get(item.id))));
  if (!groups.has(filter)) filter = "";
  if (!Object.hasOwn(page.categories, category)) category = "";
  const items = libraryItems(pageMedia(page, byId, category), filter, time, name);
  const indices = new Map(page.items.map((item, index) => [item.id, index]));
  const positions = items.map(work => indices.get(work.id));
  return {groups, filter, category, time, name, items, positions, sorted: time !== "none" || name !== "none"};
}

// Multiple entries may reference one file while keeping their own metadata and placements.
function replaceMediaFile(target, source) {
  if (mediaGroup(target) !== mediaGroup(source)) throw new Error("Choose the same media type.");
  for (const key of ["path", "fileName", "uploadedAt", "fileModifiedAt"]) {
    if (source[key] === undefined) delete target[key];
    else target[key] = source[key];
  }
}

function mediaUsage(catalog, id) {
  return {
    pages: catalog.pages.filter(page => page.items.some(item => item.id === id)),
    covers: [...catalog.media, ...catalog.pages].filter(item => item.cover === id),
    icons: catalog.pages.filter(page => page.icon === id),
    profile: catalog.photo === id,
    resume: catalog.resume === id,
    logo: catalog.logo === id,
  };
}

function mediaDeletionBlocker(usage) {
  if (usage.icons.length) return "Choose a different page icon for " + usage.icons.map(page => page.title).join(", ") + " first.";
  if (usage.profile) return "Choose a different profile photo first.";
  if (usage.resume) return "Clear or change the resume in Profile first.";
  if (usage.logo) return "Choose a different site logo first.";
  return "";
}

function removeMedia(catalog, id) {
  const usage = mediaUsage(catalog, id);
  const blocker = mediaDeletionBlocker(usage);
  if (blocker) throw new Error(blocker);
  for (const page of usage.pages) page.items = page.items.filter(item => item.id !== id);
  for (const item of usage.covers) delete item.cover;
  catalog.media = catalog.media.filter(item => item.id !== id);
}

function removePageCategory(page, key) {
  for (const item of page.items) if (item.category === key) delete item.category;
  delete page.categories[key];
}

function pageMedia(page, byId, category = "") {
  return page.items.filter(item => !category || item.category === category).map(item => byId.get(item.id));
}
