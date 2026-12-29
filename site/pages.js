"use strict";

function sectionTitle(page) {
  return page.sectionTitle ?? page.title;
}

function showSectionIcon(page) {
  return page.showIcon !== false;
}

function landingPage(pages) {
  return pages[0];
}

function homeCardTitle(page) {
  return page.homeTitle || page.title;
}

// A linked card can be visible (true) or hidden (false). Unlinked pages have no setting.
function homeLinkOptions(pages, linked) {
  return pages.filter(page => page !== landingPage(pages) && Object.hasOwn(page, "showOnHome") === linked);
}

function homePages(pages) {
  return homeLinkOptions(pages, true).filter(page => page.showOnHome);
}

function pagesWithHomeFirst(editorPages, page) {
  const pages = editorPages.slice();
  const index = pages.indexOf(page);
  if (index > 0) {
    pages.splice(index, 1);
    pages.unshift(page);
  }
  return pages;
}

function createPage(catalog, title, description) {
  // Keep the route stable across renames and separate from editor settings.
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "page";
  const base = slug === "home" ? slug : "page-" + slug;
  let id = base;
  for (let suffix = 2; catalog.pages.some(page => page.id === id); suffix++) {
    id = base + "-" + suffix;
  }
  return {id, title, icon: "", inHeader: true, description, categories: {}, items: []};
}
