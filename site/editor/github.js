"use strict";

// Only the standard Pages address identifies an owner and repository unambiguously.
function pagesRepository({ protocol, hostname, pathname }) {
  const owner = /^([a-z0-9-]+)\.github\.io$/i.exec(hostname)?.[1];
  const route = /^\/(?:([\w.-]+)\/)?editor\/(?:index\.html)?$/.exec(pathname);
  if (protocol !== "https:" || !owner || !route) return null;
  return owner + "/" + (route[1] || hostname);
}

function updatedCatalog(source, original, draft) {
  const marker = "\nconst portfolio = ";
  const start = source.indexOf(marker);
  const stale = new Error("The catalog on GitHub has changed. Wait for Pages to update, then reload and reapply your edits.");
  if (start < 0) throw stale;
  const prefix = source.slice(0, start + marker.length);
  let current;
  try {
    current = JSON.parse(source.slice(prefix.length).trim().replace(/;$/, ""));
  } catch {
    throw stale;
  }
  if (JSON.stringify(current) !== JSON.stringify(original)) throw stale;
  return prefix + JSON.stringify(draft, null, 2) + ";\n";
}

async function asBase64(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.toBase64) return bytes.toBase64();
  let binary = "";
  for (let i = 0; i < bytes.length; i += 32768) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  }
  return btoa(binary);
}

// Upload immutable objects first. Only the final fast-forward makes the batch visible.
async function publishPortfolio({ token, original, draft, uploads, status }) {
  const repository = pagesRepository(location);
  if (!repository || !token.trim()) throw new Error("Open your GitHub Pages editor and enter a token.");
  const api = "https://api.github.com/repos/" + repository;
  async function request(path, body, method = body ? "POST" : "GET") {
    let response;
    try {
      response = await fetch(api + path, {
        method, cache: "no-store", credentials: "omit", redirect: "error",
        headers: {
          Authorization: "Bearer " + token,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
    } catch {
      throw new Error("GitHub could not be reached. Check your connection and repository before retrying.");
    }
    if (response.status === 401) throw new Error("GitHub rejected the token. Check that it is valid and has not expired.");
    if ([403, 404].includes(response.status)) {
      throw new Error("Check the repository, main branch and token access. Contents needs Read and write permission.");
    }
    if ([409, 422].includes(response.status)) {
      throw new Error("GitHub declined the update. Check for newer changes or branch restrictions before retrying.");
    }
    if (!response.ok) throw new Error("GitHub returned an error (" + response.status + "). Check the repository before retrying.");
    return response.json();
  }

  status("Checking the latest version…");
  const head = await request("/git/ref/heads/main");
  const parent = head.object.sha;
  const base = await request("/git/commits/" + parent);
  const files = await request("/git/trees/" + base.tree.sha + "?recursive=1");
  const entries = new Map(files.tree.map(item => [item.path, item]));
  const catalog = entries.get("site/catalog.js");
  if (files.truncated || catalog?.type !== "blob") throw new Error("Could not verify site/catalog.js on main.");
  const blob = await request("/git/blobs/" + catalog.sha);
  const source = new TextDecoder().decode(Uint8Array.from(atob(blob.content), c => c.charCodeAt(0)));
  const content = updatedCatalog(source, original, draft);
  const tree = [{ path: catalog.path, mode: "100644", type: "blob", content }];
  const media = [...new Set(draft.media.map(item => item.path).filter(path => !isMediaLink(path)))];
  for (const path of media) {
    const stored = entries.get("site/" + path);
    if (uploads.has(path) ? stored : stored?.type !== "blob") {
      throw new Error("A media file is missing or has a conflicting name. Check " + path + " on GitHub.");
    }
  }
  const folders = new Set(media.filter(path => uploads.has(path)).map(path => path.slice(0, path.lastIndexOf("/"))));
  for (const folder of folders) {
    const marker = "site/" + folder + "/.gitkeep";
    if (entries.has(marker)) tree.push({ path: marker, mode: "100644", type: "blob", sha: null });
  }
  for (const path of media) {
    if (!uploads.has(path)) continue;
    status("Uploading " + path + "…");
    const data = await request("/git/blobs", {
      encoding: "base64", content: await asBase64(uploads.get(path)),
    });
    tree.push({ path: "site/" + path, mode: "100644", type: "blob", sha: data.sha });
  }
  status("Publishing changes…");
  const next = await request("/git/trees", { base_tree: base.tree.sha, tree });
  const commit = await request("/git/commits", {
    message: "Update portfolio content", tree: next.sha, parents: [parent],
  });
  await request("/git/refs/heads/main", { sha: commit.sha, force: false }, "PATCH");
  return commit.sha;
}
