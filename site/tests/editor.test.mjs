import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const source = read("catalog.js");
const github = read("editor/github.js");
const original = runInNewContext(source + "\nportfolio");
const {createPage, sectionTitle, showSectionIcon, landingPage, pagesWithHomeFirst, homePages, homeCardTitle, homeLinkOptions} = runInNewContext(read("pages.js") +
  "\n({createPage, sectionTitle, showSectionIcon, landingPage, pagesWithHomeFirst, homePages, homeCardTitle, homeLinkOptions})");
const { pagesRepository, updatedCatalog } = runInNewContext(github + "\n({pagesRepository, updatedCatalog})");

test("detects root and project Pages sites and disables publishing off Pages", () => {
  const repo = url => pagesRepository(new URL(url));
  assert.equal(repo("https://student.github.io/editor/"), "student/student.github.io");
  assert.equal(repo("https://student.github.io/art.site/editor/index.html"), "student/art.site");
  for (const url of [
    "file:///project/site/editor/index.html", "https://student.github.io.example.org/editor/",
    "http://student.github.io/editor/", "https://student.github.io/a/b/editor/",
  ]) assert.equal(repo(url), null);
});

test("publish help closes the publish dialog before opening the same guide as header help", () => {
  const editor = read("editor/editor.js");
  const handler = editor.slice(editor.indexOf('const help = $("#help")'), editor.indexOf('$("#publish").onclick'));
  const events = [];
  const elements = {
    "#help": {cloneNode: () => ({})},
    "#send footer": {prepend(button) { this.help = button; }},
    "#guide": {showModal() { events.push("guide"); }},
  };
  const send = {open: true, close() { this.open = false; events.push("close"); }};
  runInNewContext(handler, {$: selector => elements[selector], send});
  elements["#send footer"].help.onclick();
  assert.deepEqual(events, ["close", "guide"]);
  elements["#help"].onclick();
  assert.deepEqual(events, ["close", "guide", "guide"]);
});

test("publish dialog accepts sample emails and still requires changes", () => {
  const editor = read("editor/editor.js");
  const handler = editor.slice(editor.indexOf('$("#publish").onclick'), editor.indexOf("send.onclose"));
  for (const email of ["alice.smith@gmail.com", "student@gmail.com"]) {
    const elements = {};
    const $ = selector => elements[selector] ??= {};
    const context = {
      $, repository: "student/art", validDetails: () => true, dirty: true,
      draft: {email, media: []}, publishForm: {}, confirmPublish: {}, progress: {},
      closePublish: {}, publishResult: {},
      send: {showModal() { this.open = true; }},
    };
    runInNewContext(handler, context);
    $("#publish").onclick();
    assert.equal(context.send.open, true);
    assert.equal(context.publishForm.hidden, false);
    assert.equal(context.confirmPublish.hidden, false);
    assert.match($("#destination").textContent, /updating your portfolio website/);
    assert.equal($("#repository-name").textContent, "student/art");
    assert.equal($("#publish-repository").hidden, false);
    assert.equal($("#visibility").hidden, false);
    context.dirty = false;
    $("#publish").onclick();
    assert.equal(context.publishForm.hidden, true);
    assert.equal($("#publish-repository").hidden, true);
    assert.equal($("#visibility").hidden, true);
    assert.equal($("#destination").textContent, "No unpublished changes.");
  }
});

test("publish shows failure, supports retry and resets the primary Done button on reopen", async () => {
  const editor = read("editor/editor.js");
  const handler = editor.slice(editor.indexOf('$("#publish").onclick'), editor.indexOf("for (const dialog", editor.indexOf("send.onclose")));
  const elements = {};
  const $ = selector => elements[selector] ??= {};
  const context = {
    $, repository: "student/art", validDetails: () => true, dirty: true,
    send: {showModal() {}}, publishForm: {}, confirmPublish: {}, closePublish: {},
    publishResult: {}, publishHelp: {}, publishing: false, token: {value: ""},
    progress: {append(link) { this.link = link; }}, document: {createElement: () => ({})},
    original, draft: {}, uploads: new Map(), structuredClone, changed() {},
    publishPortfolio: async () => { throw new Error("Access denied"); },
  };
  runInNewContext(handler, context);
  const {publishForm, publishResult, closePublish} = context;
  $("#publish").onclick();
  await publishForm.onsubmit({preventDefault() {}});
  assert.equal(publishResult.textContent, "Failure!");
  assert.equal(publishResult.className, "error");
  assert.equal($("#destination").textContent, "Access denied");
  assert.equal(publishForm.hidden, false);
  context.publishPortfolio = async () => "abcdef123";
  const retry = publishForm.onsubmit({preventDefault() {}});
  assert.equal(publishResult.textContent, "");
  await retry;
  assert.equal(publishResult.textContent, "Success!");
  assert.equal(publishResult.className, "success");
  assert.match($("#destination").textContent, /^Changes committed\. GitHub Pages/);
  assert.equal(closePublish.textContent, "Done");
  assert.equal(closePublish.className, "primary");
  assert.equal(closePublish.disabled, false);
  $("#publish").onclick();
  assert.equal(publishResult.textContent, "");
  assert.equal(closePublish.textContent, "Cancel");
  assert.equal(closePublish.className, "outline");
});

test("editor preserves reordered pages, custom navigation, categories and Unicode text", () => {
  const draft = structuredClone(original);
  draft.pages.reverse();
  draft.phone = "+1 (555) 010-1234";
  draft.linkedin = "https://www.linkedin.com/in/student-name/";
  draft.x = "@student";
  const music = structuredClone(createPage(draft, "Recordings", "Recent music"));
  draft.pages.push(music);
  Object.assign(music, {sectionTitle: "Listen", inHeader: false});
  music.categories = {piano: {title: "Piano", description: "Piano recordings"}};
  music.items.push({id: draft.media[0].id, category: "piano"});
  draft.media[0].date = "Late spring 2024 – early 2025";
  draft.about = 'A "portrait" 🎨\n</script> and a backtick ' + String.fromCharCode(96);
  const output = updatedCatalog(source, original, draft);
  const result = runInNewContext(output + "\n({portfolio})");
  assert.deepEqual(structuredClone(result.portfolio), draft);
  assert.equal(updatedCatalog(output, draft, draft), output);
  assert.throws(() => updatedCatalog(output, original, draft), /has changed/);
  assert.throws(() => updatedCatalog("const portfolio = alert(1)", original, draft), /has changed/);
});

test("page headings follow page names until customized and page routes survive renames", () => {
  const draft = {pages: [], media: [], logo: "logo"};
  const page = createPage(draft, "Media", "Work");
  draft.pages.push(page);
  assert.notEqual(page.id, "media");
  const id = page.id;
  assert.equal(sectionTitle(page), "Media");
  page.title = "Films";
  assert.equal(sectionTitle(page), "Films");
  // A cleared draft must stay blank for required-field validation after reordering.
  page.sectionTitle = "";
  assert.equal(sectionTitle(page), "");
  page.sectionTitle = "Short films";
  page.title = "Cinema";
  assert.equal(sectionTitle(page), "Short films");
  assert.equal(page.id, id);
  const second = createPage(draft, "Media", "More work");
  assert.notEqual(second.id, id);
  assert.notEqual(page.categories, second.categories);
  assert.notEqual(page.items, second.items);
  assert.equal(page.icon, "");
  assert.equal(page.inHeader, true);
  draft.media.push({id: "icon-book"});
  const home = createPage(draft, "Home", "Intro");
  assert.equal(home.icon, "");
  draft.pages.push(home);
  assert.equal(landingPage(draft.pages), page);
});

test("heading icons default to visible and can be hidden per page without losing the icon", () => {
  const draft = structuredClone(original);
  const page = createPage(draft, "Films", "Short films");
  assert.equal(showSectionIcon(page), true);
  page.icon = "icon-camera";
  page.showIcon = false;
  draft.pages.push(page);
  const saved = runInNewContext(updatedCatalog(source, original, draft) + "\nportfolio");
  assert.equal(showSectionIcon(saved.pages.at(-1)), false);
  assert.equal(saved.pages.at(-1).icon, page.icon);
  assert.equal(showSectionIcon({title: "Home"}), true);
});

test("choosing Home keeps editor rows stable and puts the selection first in the saved catalog", () => {
  const draft = structuredClone(original);
  draft.pages = ["Home", "Work", "About"].map(title => structuredClone(createPage({pages: []}, title, title)));
  const [first, second, third] = draft.pages;
  const rows = draft.pages;
  draft.pages = pagesWithHomeFirst(rows, third);
  assert.equal(landingPage(draft.pages), third);
  assert.deepEqual(draft.pages, [third, first, second]);
  assert.deepEqual(rows, [first, second, third]);
  const saved = runInNewContext(updatedCatalog(source, original, draft) + "\nportfolio");
  assert.equal(landingPage(saved.pages).id, third.id);
  assert.deepEqual(pagesWithHomeFirst(rows, second), [second, first, third]);
  assert.deepEqual(pagesWithHomeFirst(rows, first), [first, second, third]);
  rows.pop();
  assert.deepEqual(pagesWithHomeFirst(rows, third), [first, second]);
  assert.equal(landingPage([]), undefined);
});

test("Home cards follow page order and titles independently of menu visibility and the current Home", () => {
  const draft = structuredClone(original);
  draft.pages = ["Home", "Art", "Music"].map(title => structuredClone(createPage({pages: []}, title, title)));
  const [home, art, music] = draft.pages;
  assert.deepEqual(homeLinkOptions(draft.pages, false), [art, music]);
  assert.deepEqual(homePages(draft.pages), []);
  art.showOnHome = music.showOnHome = true;
  art.inHeader = false;
  art.title = "Gallery";
  art.sectionTitle = "Recent work";
  assert.equal(homeCardTitle(art), "Gallery");
  art.homeTitle = "Sketchbook";
  art.title = "Illustrations";
  art.cover = "custom-cover";
  assert.deepEqual(homePages(draft.pages), [art, music]);
  music.showOnHome = false;
  assert.deepEqual(homeLinkOptions(draft.pages, true), [art, music]);
  assert.deepEqual(homeLinkOptions(draft.pages, false), []);
  const saved = structuredClone(runInNewContext(updatedCatalog(source, original, draft) + "\nportfolio"));
  assert.deepEqual(homePages(saved.pages), [art]);
  assert.equal(homeCardTitle(saved.pages[1]), "Sketchbook");
  draft.pages = pagesWithHomeFirst(draft.pages, art);
  assert.deepEqual(homeLinkOptions(draft.pages, false), [home]);
  home.showOnHome = true;
  assert.deepEqual(homePages(draft.pages), [home]);
  delete home.showOnHome;
  assert.deepEqual(homeLinkOptions(draft.pages, false), [home]);
  assert.deepEqual(homePages(draft.pages), []);
});

function mockGitHub({ fail, status, stale = false, missing = false, batch = false } = {}) {
  const requests = [];
  const uploads = new Map();
  const draft = structuredClone(original);
  draft.about = "Updated profile";
  draft.media.push({id: "drive", type: "other", title: "Linked file", path: "https://drive.google.com/file/d/abc/view"});
  function upload(type, path, contents) {
    draft.media.push({id: "new-" + (type === "image" ? path.split(".").pop() : type), title: "Test " + type, type, path});
    uploads.set(path, new Blob([contents]));
  }
  upload("audio", "assets/uploaded/audio/new.mp3", "ID3 recording");
  // Reusing an uploaded file in another entry must still write only one blob and tree path.
  draft.media.push({...draft.media.at(-1), id: "another-recording"});
  if (batch) {
    upload("image", "assets/uploaded/images/new.webp", "RIFF....WEBP");
    upload("image", "assets/uploaded/animations/loop.gif", "GIF89a");
    upload("image", "assets/uploaded/icons/icon.svg", '<svg xmlns="http://www.w3.org/2000/svg"/>');
    upload("video", "assets/uploaded/videos/new.mov", "....ftypqt  ");
    upload("other", "assets/uploaded/other/notes.md", "# Notes");
    for (const page of draft.pages) page.items.push({id: "new-video"});
  }
  const existing = original.media.map(item => item.path);
  if (missing) existing.pop();
  existing.push("assets/uploaded/videos/.gitkeep", "assets/uploaded/animations/.gitkeep", "assets/uploaded/icons/.gitkeep",
    "assets/uploaded/other/.gitkeep", "assets/core/other/.gitkeep");
  const tree = ["catalog.js", ...existing].map(path => ({ path: "site/" + path, type: "blob", sha: "old" }));
  const remote = stale ? updatedCatalog(source, original, draft) : source;
  const replies = {
    "ref/heads/main": { object: { sha: "head" } },
    "commits/head": { tree: { sha: "root" } },
    "trees/root?recursive=1": { tree },
    "blobs/old": { content: Buffer.from(remote).toString("base64") },
    blobs: { sha: "new-file" },
    trees: { sha: "new-tree" },
    commits: { sha: "new-commit" },
    "refs/heads/main": {},
  };
  const token = "unit-test-only";
  const environment = {
    location: new URL("https://student.github.io/art/editor/"),
    atob, btoa, TextDecoder,
    fetch: async (url, options) => {
      requests.push({url, options});
      const path = url.split("/git/")[1];
      if (path === fail) return new Response(null, {status});
      if (!Object.hasOwn(replies, path)) throw new Error("Unexpected call");
      return Response.json(replies[path]);
    },
  };
  const publish = runInNewContext(source + "\n" + read("media.js") + "\n" + github + "\npublishPortfolio", environment);
  const run = () => publish({ original, draft, uploads, token, status() {} });
  return {run, requests, token};
}

test("one non-forced update commits media and catalog together, preserving other files", async () => {
  const {run, requests, token} = mockGitHub();
  assert.equal(await run(), "new-commit");
  for (const {url, options} of requests) {
    assert.ok(url.startsWith("https://api.github.com/repos/student/art/git/"));
    assert.equal(options.headers.Authorization, "Bearer " + token);
    assert.equal(options.redirect, "error");
    assert.equal(options.credentials, "omit");
    assert.ok(!url.includes(token) && !options.body?.includes(token));
  }
  const writes = requests.filter(r => r.options.method !== "GET");
  assert.deepEqual(writes.map(r => r.options.method), ["POST", "POST", "POST", "PATCH"]);
  const [file, tree, commit, ref] = writes.map(r => JSON.parse(r.options.body));
  assert.equal(Buffer.from(file.content, "base64").toString(), "ID3 recording");
  assert.equal(tree.base_tree, "root");
  assert.deepEqual(tree.tree.map(e => e.path), ["site/catalog.js", "site/assets/uploaded/audio/new.mp3"]);
  assert.match(tree.tree[0].content, /Updated profile/);
  assert.ok(tree.tree[0].content.includes("https://drive.google.com/file/d/abc/view"));
  assert.equal(tree.tree[1].sha, "new-file");
  assert.deepEqual(commit.parents, ["head"]);
  assert.equal(commit.tree, "new-tree");
  assert.deepEqual(ref, {sha: "new-commit", force: false});
});

test("stale catalog, missing files and denied tokens stop before any writes", async () => {
  for (const [scenario, reason] of [
    [{stale: true}, /catalog on GitHub has changed/],
    [{missing: true}, /media file/],
    [{fail: "ref/heads/main", status: 401}, /rejected the token/],
    [{fail: "ref/heads/main", status: 403}, /Check the repository, main branch, and token access\. Contents need Read and Write permission\./],
  ]) {
    const {run, requests} = mockGitHub(scenario);
    await assert.rejects(run(), reason);
    assert.ok(requests.every(r => r.options.method === "GET"));
  }
});

test("failed uploads never advance main, and a concurrent push is never forced through", async () => {
  const failed = mockGitHub({fail: "blobs", status: 500});
  await assert.rejects(failed.run(), /500/);
  assert.ok(failed.requests.every(r => r.options.method !== "PATCH"));
  const conflict = mockGitHub({fail: "refs/heads/main", status: 422});
  await assert.rejects(conflict.run(), /newer changes/);
  const updates = conflict.requests.filter(r => r.options.method === "PATCH");
  assert.equal(updates.length, 1);
  assert.equal(JSON.parse(updates[0].options.body).force, false);
});

test("publishing media retires markers only in newly populated folders", async () => {
  const {run, requests} = mockGitHub({batch: true});
  await run();
  const writes = requests.filter(r => r.options.method === "POST");
  assert.equal(writes.filter(r => r.url.endsWith("/blobs")).length, 6);
  const {tree} = JSON.parse(writes.find(r => r.url.endsWith("/trees")).options.body);
  assert.deepEqual(tree.map(entry => entry.path).sort(),
    ["site/assets/uploaded/animations/.gitkeep", "site/assets/uploaded/animations/loop.gif", "site/assets/uploaded/audio/new.mp3",
      "site/assets/uploaded/icons/.gitkeep", "site/assets/uploaded/icons/icon.svg",
      "site/assets/uploaded/images/new.webp", "site/assets/uploaded/other/.gitkeep", "site/assets/uploaded/other/notes.md",
      "site/assets/uploaded/videos/.gitkeep", "site/assets/uploaded/videos/new.mov",
      "site/catalog.js"]);
  for (const entry of tree.filter(entry => entry.path.endsWith(".gitkeep"))) assert.equal(entry.sha, null);
});
