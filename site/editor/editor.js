"use strict";

const $ = selector => document.querySelector(selector);
const draft = structuredClone(portfolio);
// Keep editor rows in place while Preview and the saved catalog put Home first.
const editorPages = draft.pages.slice();
let original = portfolio;
const uploads = new Map();
// Keep recently published media available for preview while Pages deploys.
const published = new Map();
const localURLs = new Map();
const mediaById = id => draft.media.find(item => item.id === id);
let section = draft.pages.find(page => page.id === "artwork")?.id || landingPage(draft.pages)?.id || "pages";
const editorTitle = document.title;
let dirty = false;

function changed() {
  dirty = JSON.stringify(original) !== JSON.stringify(draft);
  $("#changes").textContent = dirty && repository ? "Unpublished Changes" : "";
  document.title = (dirty ? "• " : "") + editorTitle;
}
window.addEventListener("beforeunload", event => {
  if (dirty || $("#item").open || $("#selector-upload").open) {
    event.preventDefault();
    event.returnValue = true;
  }
});

function remember(path, file) {
  uploads.set(path, file);
  localURLs.set(path, URL.createObjectURL(file));
}
function forget(path) {
  if (draft.media.some(work => work.path === path)) return;
  if (localURLs.has(path)) URL.revokeObjectURL(localURLs.get(path));
  localURLs.delete(path);
  uploads.delete(path);
  published.delete(path);
}
const url = id => {
  const {path} = mediaById(id);
  if (isMediaLink(path)) return driveFile(path)?.thumbnail || path;
  return localURLs.get(path) || "../" + path;
};

const details = $("#details");
const currentPage = () => draft.pages.find(page => page.id === section);
const clone = id => $(id).content.firstElementChild.cloneNode(true);

function bind(input, target, key, update = () => {}) {
  input.value = target[key] || "";
  input.oninput = () => {
    input.setCustomValidity("");
    target[key] = input.value.trim();
    update();
    changed();
  };
}

details.onsubmit = event => event.preventDefault();
for (const [key, network] of Object.entries(socialNetworks)) {
  const label = clone("#social-field");
  label.querySelector("span").textContent = network.label;
  label.querySelector("input").name = key;
  $("#social-fields").append(label);
}
for (const input of details.querySelectorAll("#profile [name]")) bind(input, draft, input.name);

// Build each mobile menu from the current sidebar so page edits appear immediately.
$('nav button[value="pages"]').prepend(pageIcon());
const navDialog = $("#nav-dialog");
const navOptions = $("#nav-options");
for (const group of document.querySelectorAll('nav [role="group"]')) {
  const heading = group.querySelector("h2 span");
  const trigger = clone("#nav-trigger");
  trigger.prepend(heading.cloneNode(true));
  group.prepend(trigger);
  trigger.onclick = () => {
    $("#nav-title").replaceChildren(heading.cloneNode(true));
    navOptions.replaceChildren(...Array.from(group.querySelectorAll("button[value]"), button => {
      const option = button.cloneNode(true);
      option.onclick = () => {
        navDialog.close();
        selectSection(button.value);
      };
      return option;
    }));
    navDialog.showModal();
    (navOptions.querySelector("[aria-current]") || navOptions.firstElementChild).focus();
  };
}
navDialog.onclose = () => navOptions.replaceChildren();
window.matchMedia("(max-width: 900px)").onchange = event => {
  if (!event.matches && navDialog.open) {
    navDialog.close();
    $("nav [aria-current]").focus();
  }
};

function renderNav() {
  $("#page-nav").hidden = !draft.pages.length;
  for (const button of document.querySelectorAll("nav [data-page]")) button.remove();
  for (const page of editorPages) {
    const button = document.createElement("button");
    button.dataset.page = page.id;
    button.value = page.id;
    button.append(pageIcon(page.icon, url), page.title || "Untitled");
    $("#page-nav").append(button);
  }
  for (const button of document.querySelectorAll("nav button[value]")) {
    button.onclick = () => selectSection(button.value);
  }
  updateCurrentSection();
}

function updateCurrentSection() {
  for (const group of document.querySelectorAll('nav [role="group"]')) {
    const current = group.querySelector('button[value="' + section + '"]');
    group.querySelector("[aria-current]")?.removeAttribute("aria-current");
    group.querySelector(".nav-trigger small").textContent = current ? "· " + current.textContent : "";
    if (current) {
      current.setAttribute("aria-current", "page");
      $("#section").textContent = current.textContent;
    }
  }
}

function selectSection(value) {
  section = value;
  const page = currentPage();
  for (const panel of details.querySelectorAll("section")) panel.hidden = (panel.dataset.page || panel.id) !== section;
  if (page && page === landingPage(draft.pages)) renderDisplayPages();
  $("#add-page").hidden = section !== "pages";
  updateCurrentSection();
  $("#profile-photo img").src = url(draft.photo);
  $("#categories").open = false;
  $("#category-section").hidden = !page;
  $("#page-media-tools").hidden = !page;
  $("#library-tools").hidden = section !== "media";
  $("main").scrollTop = 0;
  renderList();
}

function validDetails() {
  if (!draft.pages.length) {
    selectSection("pages");
    $("#add-page").focus();
    alert("Add a page before previewing or publishing your portfolio.");
    return false;
  }
  for (const input of details.querySelectorAll("input, textarea, select")) {
    if (input.required && !input.value.trim()) input.setCustomValidity("Fill in this field.");
    if (input.name === "email" && !/^[^\s@:?]+@[^\s@:?]+\.[^\s@:?]+$/.test(draft.email)) {
      input.setCustomValidity("Enter an email address with a domain.");
    }
    if (input.name === "phone" && draft.phone && !phoneLink(draft.phone)) {
      input.setCustomValidity("Enter a phone number, including the country code if needed.");
    }
    if (Object.hasOwn(socialNetworks, input.name) && input.value.trim() && !socialProfile(input.name, input.value)) {
      input.setCustomValidity("Enter a " + socialNetworks[input.name].label + " username or profile URL.");
    }
    if (!input.validity.valid) {
      const panel = input.closest("section");
      selectSection(panel.dataset.page || panel.id);
      input.reportValidity();
      return false;
    }
  }
  return true;
}

function setAction(button, label, callback, disabled = false) {
  button.setAttribute("aria-label", label);
  button.title = label;
  button.disabled = disabled;
  button.onclick = callback;
}

function orderControls(row, title, list, index, refresh, {positions, pinnedIndex} = {}) {
  for (const [direction, offset] of [["up", -1], ["down", 1]]) {
    let target = index + offset;
    if (target === pinnedIndex) target += offset;
    setAction(row.querySelector("." + direction), "Move " + title + " " + direction, () => {
      const container = row.parentElement;
      const from = positions ? positions[index] : index;
      const to = positions ? positions[target] : target;
      [list[from], list[to]] = [list[to], list[from]];
      refresh();
      changed();
      const moved = container.children[target];
      const button = moved.querySelector("." + direction);
      (button.disabled ? moved.querySelector(".order button:enabled") : button).focus();
    }, index === pinnedIndex || target < 0 || target >= (positions || list).length);
  }
}

const linkDialog = $("#link-pages");
const linkOptions = $("#link-options");
const linkSubmit = linkDialog.querySelector(".primary");

function openPagePicker() {
  const available = homeLinkOptions(draft.pages, false);
  linkOptions.replaceChildren(...available.map(page => {
    const label = clone("#link-option");
    label.querySelector("input").value = page.id;
    label.append(pageIcon(page.icon, url), page.title || "Untitled");
    return label;
  }));
  linkDialog.querySelector("p").hidden = available.length > 0;
  linkSubmit.disabled = true;
  linkDialog.showModal();
}

linkOptions.onchange = () => {
  linkSubmit.disabled = !linkOptions.querySelector(":checked");
};
linkDialog.querySelector("form").onsubmit = event => {
  event.preventDefault();
  const selected = new Set(new FormData(event.currentTarget).getAll("page"));
  if (!selected.size) return;
  for (const page of homeLinkOptions(draft.pages, false)) {
    if (selected.has(page.id)) page.showOnHome = true;
  }
  linkDialog.close();
  renderDisplayPages();
  changed();
  $(".display-heading button").focus();
};

function renderDisplayPages() {
  const panel = details.querySelector(".page-content:not([hidden])");
  panel.querySelector(".display-pages")?.remove();
  const list = clone("#display-pages");
  const linked = homeLinkOptions(draft.pages, true);
  list.querySelector(".display-heading button").onclick = openPagePicker;
  list.querySelector("p").hidden = linked.length > 0;
  for (const page of linked) {
    const row = clone("#display-page");
    row.querySelector("legend").append(pageIcon(page.icon, url), page.title || "Untitled");
    const show = row.querySelector('[name="showOnHome"]');
    show.checked = page.showOnHome;
    show.onchange = () => {
      page.showOnHome = show.checked;
      changed();
    };
    const title = row.querySelector('[name="homeTitle"]');
    bind(title, page, "homeTitle", () => {
      if (!page.homeTitle || page.homeTitle === page.title) delete page.homeTitle;
    });
    title.value = homeCardTitle(page);
    title.placeholder = page.title;
    title.onblur = () => { title.value = homeCardTitle(page); };

    const thumb = row.querySelector(".thumb");
    const change = row.querySelector(".outline");
    function drawCover() {
      thumb.replaceChildren();
      if (page.cover) renderThumbnail(thumb, mediaById(page.cover));
      else thumb.append(pageIcon(page.icon, url));
      change.textContent = page.cover ? "Change Media" : "Select Media";
      change.setAttribute("aria-description", "Current cover: " + (mediaById(page.cover)?.title || "Default"));
    }
    change.onclick = () => selectMedia({type: "image", group: "image", current: page.cover}, work => {
      page.cover = work.id;
      drawCover();
      changed();
    });
    setAction(row.querySelector(".remove"), "Unlink " + page.title + " from Home", () => {
      showDeleteDialog("Unlink Page", "Remove “" + page.title +
        "” from Display Pages? The page and its content will stay in your portfolio.", () => {
        delete page.showOnHome;
        renderDisplayPages();
        changed();
        $(".display-heading button").focus();
      });
    });
    drawCover();
    list.append(row);
  }
  panel.append(list);
}

function syncPageOrder(home = landingPage(draft.pages)) {
  draft.pages = pagesWithHomeFirst(editorPages, home);
}

function updatePageControls() {
  const rows = $("#pages").children;
  const pinnedIndex = editorPages.indexOf(landingPage(draft.pages));
  editorPages.forEach((page, index) => {
    const row = rows[index];
    const home = row.querySelector('[name="homePage"]');
    home.checked = index === pinnedIndex;
    home.setAttribute("aria-disabled", home.checked);
    orderControls(row, page.title, editorPages, index, () => {
      syncPageOrder();
      renderPageSettings();
      renderNav();
    }, {pinnedIndex});
  });
}

function renderPageSettings() {
  $("#pages").replaceChildren();
  for (const panel of details.querySelectorAll(".page-content")) panel.remove();
  for (const page of editorPages) {
    const panel = clone("#page-fields");
    panel.dataset.page = page.id;
    const heading = panel.querySelector('input[type="text"]');
    const showIcon = panel.querySelector(".icon-toggle input");
    showIcon.name = page.id + ".showIcon";
    showIcon.checked = showSectionIcon(page);
    showIcon.onchange = () => {
      if (showIcon.checked) delete page.showIcon;
      else page.showIcon = false;
      changed();
    };
    const description = panel.querySelector("textarea");
    heading.name = page.id + ".sectionTitle";
    description.name = page.id + ".description";
    bind(description, page, "description");
    bind(heading, page, "sectionTitle", () => {
      if (page.sectionTitle && page.sectionTitle === page.title) delete page.sectionTitle;
    });
    heading.value = sectionTitle(page);
    details.append(panel);
    const row = clone("#page-settings");
    row.dataset.id = page.id;
    const title = row.querySelector("input");
    const icon = row.querySelector(".icon-choice");
    const menu = row.querySelector('[name="inHeader"]');
    menu.checked = page.inHeader;
    menu.onchange = () => {
      page.inHeader = menu.checked;
      changed();
    };
    const home = row.querySelector('[name="homePage"]');
    home.onclick = event => {
      if (page === landingPage(draft.pages)) return event.preventDefault();
      syncPageOrder(page);
      updatePageControls();
      details.querySelector(".display-pages")?.remove();
      changed();
    };
    const remove = row.querySelector(".remove");
    const updateActions = () => {
      const name = page.title || "Untitled";
      menu.setAttribute("aria-label", "Menu Bar for " + name);
      home.setAttribute("aria-label", "Home Page for " + name);
      setAction(remove, "Delete " + name, () => confirmPageDeletion(page));
    };
    updateActions();
    bind(title, page, "title", () => {
      heading.setCustomValidity("");
      heading.value = sectionTitle(page);
      renderNav();
      updatePageControls();
      updateActions();
    });
    const changeIcon = icon.querySelector("button");
    function drawIcon() {
      icon.querySelector(".icon-preview").replaceChildren(pageIcon(page.icon, url));
      changeIcon.setAttribute("aria-label", "Change Icon (current: " + (mediaById(page.icon)?.title || "Page") + ")");
    }
    drawIcon();
    changeIcon.onclick = () => selectMedia({group: "icon", current: page.icon}, work => {
      page.icon = work.id;
      drawIcon();
      renderNav();
      changed();
    });
    $("#pages").append(row);
  }
  updatePageControls();
}

const newPage = $("#new-page");
const pageForm = newPage.querySelector("form");
$("#add-page").onclick = () => {
  pageForm.reset();
  newPage.showModal();
};
pageForm.onsubmit = event => {
  event.preventDefault();
  for (const field of pageForm.querySelectorAll("[required]")) {
    field.value = field.value.trim();
    if (!field.reportValidity()) return;
  }
  const {title, description} = pageForm.elements;
  editorPages.push(createPage(draft, title.value, description.value));
  syncPageOrder();
  newPage.close();
  renderPageSettings();
  renderNav();
  changed();
  $("#pages").lastElementChild.querySelector("input").focus();
};

function showDeleteDialog(action, message, onConfirm) {
  const dialog = $("#delete-dialog");
  const confirmButton = dialog.querySelector(".primary");
  $("#delete-title").textContent = onConfirm ? action + "?" : action;
  $("#delete-message").textContent = message;
  dialog.querySelector("[data-close]").textContent = onConfirm ? "Cancel" : "Close";
  confirmButton.hidden = !onConfirm;
  confirmButton.textContent = action;
  confirmButton.onclick = onConfirm ? () => {
    dialog.close();
    onConfirm();
  } : null;
  dialog.showModal();
}

function confirmPageDeletion(page) {
  let message = "Delete “" + (page.title || "Untitled") +
    "” and its categories? Its files will stay in Media.";
  if (page === landingPage(draft.pages) && draft.pages[1]) {
    message += " “" + (draft.pages[1].title || "Untitled") + "” will become the home page.";
  }
  showDeleteDialog("Delete Page", message, () => {
    const index = editorPages.indexOf(page);
    editorPages.splice(index, 1);
    syncPageOrder();
    renderPageSettings();
    renderNav();
    changed();
    const rows = $("#pages").children;
    const next = rows[index] || rows[index - 1];
    (next?.querySelector("input") || $("#add-page")).focus();
  });
}

function removeItem(entry) {
  const page = currentPage();
  if (page) {
    const message = "Remove “" + entry.title + "” from “" + (page.title || "Untitled") +
      "”? It will stay in Media and on any other pages that use it.";
    return showDeleteDialog("Remove from Page", message, () => {
      page.items = page.items.filter(item => item.id !== entry.id);
      changed();
      renderList();
    });
  }
  const usage = mediaUsage(draft, entry.id);
  const blocker = mediaDeletionBlocker(usage);
  if (blocker) return showDeleteDialog("Can’t Delete Media", "“" + entry.title + "” is in use. " + blocker);
  const notes = ["Delete “" + entry.title + "” from Media?"];
  if (usage.pages.length) notes.push("This will also remove it from " + usage.pages.map(page => page.title).join(", ") + ".");
  if (usage.covers.length) notes.push("This will reset the cover artwork for " + usage.covers.map(work => work.title).join(", ") + ".");
  notes.push(isMediaLink(entry.path) ? "The original file will stay on its host." : "Previously published files stay in the repository.");
  showDeleteDialog("Delete Media", notes.join("\n"), () => {
    removeMedia(draft, entry.id);
    forget(entry.path);
    changed();
    renderList();
  });
}

function categoryOptions(page) {
  return Object.entries(page.categories).map(([key, value]) => new Option(value.title, key));
}

function renderCategories(page) {
  const list = $("#category-list");
  list.replaceChildren();
  const keys = Object.keys(page.categories);
  $("#categories summary span").textContent = "(" + keys.length + ")";
  keys.forEach((key, index) => {
    const category = page.categories[key];
    const { title, description } = category;
    const row = clone("#row");
    row.querySelector(".thumb").remove();
    row.querySelector("strong").textContent = title;
    row.querySelector(".caption span").textContent = description;
    orderControls(row, title, keys, index, () => {
      page.categories = Object.fromEntries(keys.map(id => [id, page.categories[id]]));
      renderList();
    });
    setAction(row.querySelector(".edit"), "Edit " + title, () => editItem(category, "category"));
    setAction(row.querySelector(".remove"), "Remove " + title, () => {
      const message = "Delete “" + title + "”? Its media will stay on this page without a category.";
      showDeleteDialog("Delete Category", message, () => {
        removePageCategory(page, key);
        changed();
        renderList();
      });
    });
    list.append(row);
  });
}

function renderThumbnail(thumb, entry) {
  const {type} = entry;
  thumb.classList.toggle("icon-thumb", mediaGroup(entry) === "icon");
  const id = entry.cover || (type === "image" || driveFile(entry.path) ? entry.id : null);
  if (id) {
    const image = new Image();
    image.alt = "";
    image.loading = "lazy";
    image.onerror = () => {
      image.onerror = null;
      image.className = "default-cover";
      image.src = "../assets/core/icons/file-types/other-file.svg";
    };
    image.src = url(id);
    thumb.append(image);
  } else if (type === "audio" || type === "other") {
    const fileIcon = new Image();
    fileIcon.alt = "";
    fileIcon.src = "../assets/core/icons/file-types/" + type + "-file.svg";
    fileIcon.className = "default-cover";
    thumb.append(fileIcon);
  } else {
    const clip = document.createElement("video");
    clip.muted = true;
    clip.preload = "metadata";
    clip.src = url(entry.id);
    clip.onerror = () => clip.remove();
    thumb.append(clip);
  }
  if (type === "video") {
    const play = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const use = document.createElementNS(play.namespaceURI, "use");
    use.setAttribute("href", "#video");
    play.append(use);
    thumb.append(play);
  }
  thumb.setAttribute("aria-hidden", "true");
}

// Each library view keeps its own filter and sort values.
function libraryControls(container, render) {
  const buttons = container.querySelectorAll("button");
  const time = container.querySelector(".sort-time");
  const name = container.querySelector(".sort-name");
  let filter = "";
  function setFilter(value) {
    filter = value;
    for (const button of buttons) button.setAttribute("aria-pressed", button.value === filter);
  }
  for (const button of buttons) button.onclick = () => {
    setFilter(button.value);
    render();
  };
  time.onchange = name.onchange = render;
  setFilter("");
  return {
    setFilter,
    items: media => libraryItems(media, filter, time.value, name.value),
    configure({group, type}) {
      for (const button of buttons) {
        button.disabled = group ? button.value !== group :
          Boolean(type && button.value && !mediaAccept(type, button.value));
      }
      setFilter(group || "");
    },
  };
}

const libraryView = libraryControls($("#library-tools"), renderList);
const selector = $("#media-selector");
const results = $("#selector-results");
const tools = $("#library-tools").cloneNode(true);
tools.removeAttribute("id");
for (const select of tools.querySelectorAll("select")) select.removeAttribute("id");
tools.hidden = false;
results.before(tools);
const selectorView = libraryControls(tools, renderSelector);
const pageViews = new WeakMap();
const pageTools = $("#page-media-tools");
const pageType = $("#page-media-type");
const pageCategory = $("#page-media-category");
for (const label of tools.querySelectorAll(".media-sort label")) {
  pageTools.querySelector(".media-sort").append(label.cloneNode(true));
}
const pageTime = pageTools.querySelector(".sort-time");
const pageName = pageTools.querySelector(".sort-name");
pageTools.onchange = () => {
  pageViews.set(currentPage(), {
    filter: pageType.value, category: pageCategory.value, time: pageTime.value, name: pageName.value,
  });
  renderList();
};

function pageList(page) {
  const byId = new Map(draft.media.map(work => [work.id, work]));
  const view = pageMediaView(page, byId, pageViews.get(page));
  const {groups, filter, category, time, name, sorted} = view;
  pageViews.set(page, {filter, category, time, name});
  const types = Array.from($("#library-tools").querySelectorAll("button"));
  pageType.replaceChildren(...types.filter(button => !button.value || groups.has(button.value))
    .map(button => new Option(button.textContent, button.value)));
  pageType.value = filter;
  pageCategory.replaceChildren(new Option("All", ""), ...categoryOptions(page));
  pageCategory.value = category;
  pageTime.value = time;
  pageName.value = name;
  pageTools.querySelector("p").hidden = !sorted;
  return view;
}

let selection;

function selectMedia(options, choose) {
  $("#entry .sample :is(audio,video)")?.pause();
  selection = {...options, choose};
  selectorView.configure(options);
  renderSelector();
  selector.showModal();
  selector.scrollTop = 0;
}

function renderSelector() {
  const {type, page, current, resume} = selection;
  const choices = draft.media.filter(work => (!type || work.type === type) &&
    (!resume || isResumeFile(work)) &&
    !page?.items.some(item => item.id === work.id));
  const entries = selectorView.items(choices);
  $("#selector-count").textContent = "(" + entries.length + ")";
  $("#selector-empty").hidden = entries.length > 0;
  results.replaceChildren(...entries.map(work => {
    const button = clone("#media-option");
    renderThumbnail(button.querySelector(".thumb"), work);
    button.title = work.title;
    button.querySelector("strong").textContent = work.title;
    button.querySelector("small").textContent = mediaFileName(work);
    button.setAttribute("aria-pressed", work.id === current);
    button.onclick = () => {
      selector.close();
      selection.choose(work);
    };
    return button;
  }));
  results.scrollTop = 0;
}
selector.onclose = () => {
  if (selector.open) return;
  results.replaceChildren();
  selection = null;
};

function renderList() {
  const list = $("#list");
  list.replaceChildren();
  const page = currentPage();
  const library = section === "media";
  $("#add").hidden = $("#count").hidden = $("#empty").hidden = !library && !page;
  if (!library && !page) return;
  if (page) renderCategories(page);
  const view = page && pageList(page);
  const entries = library ? libraryView.items(draft.media) : view.items;
  $("#count").textContent = "(" + entries.length + ")";
  $("#empty").hidden = entries.length > 0;
  entries.forEach((entry, index) => {
    const row = clone("#row");
    row.dataset.id = entry.id;
    const {title} = entry;
    row.querySelector("strong").textContent = title;
    const group = mediaGroup(entry);
    const notes = [group[0].toUpperCase() + group.slice(1)];
    if (entry.date) notes.push(entry.date);
    if (library) {
      const usage = mediaUsage(draft, entry.id);
      if (usage.icons.length) notes.push("Page Icon");
      if (usage.profile) notes.push("Profile");
      if (usage.resume) notes.push("Resume");
      if (usage.logo) notes.push("Site Logo");
      notes.push(...usage.pages.map(page => page.title));
      if (usage.covers.length) notes.push("Cover Artwork");
      if (notes.length === 1) notes.push("Unassigned");
      row.querySelector(".filename").textContent = mediaFileName(entry);
      const download = row.querySelector(".download");
      if (isMediaLink(entry.path)) {
        download.href = entry.path;
        download.classList.add("linked");
        download.querySelector("span").textContent = "Open";
        download.title = "Open " + title;
      } else {
        download.href = url(entry.id);
        download.download = mediaDownloadName(entry);
        download.title = "Download " + title;
      }
      download.setAttribute("aria-label", download.title);
      download.hidden = false;
      row.querySelector(".order").remove();
    } else {
      const category = page.categories[page.items[view.positions[index]].category];
      if (category) notes.push(category.title);
      if (view.sorted) row.querySelector(".order").remove();
      else orderControls(row, title, page.items, index, renderList, {positions: view.positions});
    }
    row.querySelector(".caption span").textContent = notes.join(" · ");
    const thumb = row.querySelector(".thumb");
    renderThumbnail(thumb, entry);
    setAction(row.querySelector(".edit"), "Edit " + title, () => editItem(entry));
    setAction(row.querySelector(".remove"), "Remove " + title, () => removeItem(entry));
    list.append(row);
  });
}

const item = $("#item");
const form = $("#entry");
const uploadLimitMB = 50;
function setupUpload(file, {type, group, resume} = {}) {
  file.accept = resume ? resumeExtension : mediaAccept(type, group);
  let hint = file.form.querySelector(".formats");
  if (!hint) {
    hint = clone("#upload-hint");
    hint.querySelector(".upload-limit").textContent = uploadLimitMB;
    file.closest("label").after(hint, clone("#media-preview"));
  }
  const extensions = file.accept.split(",");
  hint.querySelector(".webp-note").hidden = !extensions.includes(".webp");
  hint.querySelector(".extensions").textContent = extensions.join(", ");
  return hint;
}

// Both Add Media forms share source selection, validation and type detection.
function setupSource(file, options, entry, refresh) {
  const form = file.form;
  const formats = setupUpload(file, options);
  const label = file.closest("label");
  if (!form.querySelector(".media-source")) label.before(clone("#media-source"));
  const controls = form.querySelector(".media-source");
  const {source, link, linkType} = form.elements;
  const editingLink = isMediaLink(entry?.path);
  controls.hidden = Boolean(options.category || (entry && !editingLink) || options.resume || options.group === "icon");
  source.closest("label").hidden = Boolean(entry);
  source.value = editingLink ? "link" : "upload";
  link.value = editingLink ? entry.path : "";
  linkType.value = entry?.type || options.type || "";
  linkType.disabled = Boolean(entry || options.type);
  function read() {
    if (link.disabled) return;
    const work = linkedMedia(link.value, linkType.value);
    const group = options.group || (entry && mediaGroup(entry));
    if (group && mediaGroup(work) !== group) throw new Error("Choose a link of the same media type.");
    return work;
  }
  function update() {
    const linked = !controls.hidden && source.value === "link";
    label.hidden = formats.hidden = file.disabled = Boolean(options.category || entry || linked);
    file.required = !file.disabled;
    controls.querySelector(".link-fields").hidden = link.disabled = !linked;
    link.setCustomValidity("");
    let work;
    if (linked && link.value) {
      try {
        work = read();
      } catch (error) {
        link.setCustomValidity(error.message);
      }
    }
    const upload = file.disabled ? null : file.files[0];
    const type = entry?.type || work?.type || (upload && mediaType(upload.name));
    const media = linked ? work : entry;
    showSample(form, type, upload, media, !options.category && (linked ? link.value : upload || entry));
    refresh(type, upload);
  }
  source.onchange = file.onchange = linkType.onchange = link.oninput = update;
  update();
  return read;
}

function newMedia(file, blob, link, title) {
  if (link) return {...link, id: uniqueId(title), title, uploadedAt: new Date().toISOString()};
  const work = uploadedWork(file, blob, title);
  remember(work.path, blob);
  return work;
}
const field = key => form.elements.namedItem(key);
$("#add").onclick = () => {
  const page = currentPage();
  if (!page) return editItem();
  selectMedia({page}, work => {
    page.items.push({id: work.id});
    const view = pageViews.get(page);
    view.category = "";
    if (view.filter !== mediaGroup(work)) view.filter = "";
    changed();
    renderList();
    Array.from($("#list").children).find(row => row.dataset.id === work.id).scrollIntoView({block: "nearest"});
  });
};
$("#add-category").onclick = () => editItem(null, "category");
$("#profile-photo button").onclick = () => selectMedia({type: "image", current: draft.photo}, work => {
  draft.photo = work.id;
  $("#profile-photo img").src = url(work.id);
  changed();
});

const changeResume = $("#profile-resume .outline");
const clearResume = $("#profile-resume .remove");
function updateResume() {
  const work = mediaById(draft.resume);
  const selected = isResumeFile(work);
  $("#profile-resume span").textContent = selected ? mediaFileName(work) : "None";
  clearResume.hidden = !selected;
}
changeResume.onclick = () => selectMedia({group: "other", resume: true, current: draft.resume}, work => {
  draft.resume = work.id;
  updateResume();
  changed();
});
clearResume.onclick = () => {
  draft.resume = "";
  updateResume();
  changeResume.focus();
  changed();
};

function updateLogo() {
  $("#profile-logo img").src = renderLogo(draft.logo, url);
  $("#profile-logo button").setAttribute("aria-description", "Current logo: " + (mediaById(draft.logo)?.title || draft.logo));
}
$("#profile-logo button").onclick = () => selectMedia({group: "icon", current: draft.logo}, work => {
  draft.logo = work.id;
  updateLogo();
  changed();
});

const sampleCleanup = new WeakMap();
function clearSample(form) {
  sampleCleanup.get(form)?.();
  sampleCleanup.delete(form);
}
item.onclose = () => clearSample(form);

function showSample(form, type, upload, media, hasSource) {
  clearSample(form);
  const section = form.querySelector(".media-preview");
  const sample = section.querySelector(".sample");
  section.hidden = !hasSource;
  sample.replaceChildren();
  if (!hasSource) return;

  const drive = driveFile(media?.path);
  const tag = drive || type === "image" ? "img" : type;
  if ((!upload && !media) || !["img", "audio", "video"].includes(tag)) {
    sample.textContent = "Preview unavailable";
    return;
  }
  const preview = document.createElement(tag);
  preview.hidden = true;
  if (tag === "img") preview.alt = "Media preview";
  else {
    preview.controls = true;
    preview.preload = "metadata";
    preview.playsInline = true;
  }
  sample.append(preview);
  const local = upload && URL.createObjectURL(upload);
  const remote = isMediaLink(media?.path);
  const src = local || drive?.thumbnail || (remote ? media.path : url(media.id));
  let timeout;
  function finish(success) {
    clearTimeout(timeout);
    if (!sample.contains(preview)) return;
    if (success) preview.hidden = false;
    else sample.textContent = "Preview unavailable";
  }
  preview.onload = preview.onloadedmetadata = () => finish(true);
  preview.onerror = () => finish(false);
  // Avoid requesting each partial URL as the user types.
  const start = setTimeout(() => {
    timeout = setTimeout(() => finish(false), 15000);
    preview.src = src;
  }, remote ? 300 : 0);
  sampleCleanup.set(form, () => {
    clearTimeout(start);
    clearTimeout(timeout);
    preview.pause?.();
    preview.remove();
    preview.removeAttribute("src");
    if (local) URL.revokeObjectURL(local);
  });
}

function showField(key, visible) {
  field(key).disabled = !visible;
  field(key).closest("label").hidden = !visible;
}

function editItem(entry, kind = "media") {
  const category = kind === "category";
  const page = currentPage();
  const placement = page?.items.find(item => item.id === entry?.id);
  const file = field("file");
  let type;
  let cover = entry?.cover || "";
  form.reset();
  const title = (entry ? "Edit " : "Add ") + (category ? "Category" : "Media");
  $("#item-title").textContent = title;
  $("#entry footer .primary").textContent = !entry && !category ? title : "Apply Changes";
  $("#item .error").textContent = "";
  if (page) {
    field("category").replaceChildren(new Option("None", ""), ...categoryOptions(page));
    field("category").value = placement?.category || "";
  }
  showField("date", !category);
  field("title").placeholder = category ? "e.g. Portraits" : uploadForm.elements.title.placeholder;
  field("description").placeholder = category ? "e.g. Portraits of friends and family." : uploadForm.elements.description.placeholder;
  for (const key of ["title", "date", "medium", "alt", "description"]) {
    field(key).value = entry?.[key] || "";
  }
  function refresh(actual) {
    type = actual;
    showField("category", Boolean(page && !category));
    for (const key of ["alt", "medium"]) showField(key, type === "image");
    $("#cover-choice").hidden = type !== "video" && type !== "audio";
    $("#item .error").textContent = "";
    updateCover();
  }
  const audioCover = $("#audio-cover");
  const changeCover = $("#cover-choice .outline");
  function updateCover() {
    const audio = type === "audio";
    const title = mediaById(cover)?.title || "Default";
    audioCover.hidden = !audio;
    audioCover.replaceChildren();
    if (audio) renderThumbnail(audioCover, {type: "audio", cover});
    changeCover.textContent = audio ? "Change Media" : "Select Media";
    changeCover.setAttribute("aria-description", "Current cover: " + title);
    const caption = $("#cover-choice div span");
    caption.hidden = audio;
    caption.textContent = audio ? "" : title;
    $("#cover-choice .link").hidden = !cover;
    updatePoster(cover);
  }
  changeCover.onclick = () => selectMedia({type: "image", group: type === "audio" ? "image" : undefined, current: cover}, work => {
    cover = work.id;
    updateCover();
  });
  $("#cover-choice .link").onclick = () => {
    cover = "";
    updateCover();
  };
  function updatePoster(id) {
    const video = $("#entry .sample video");
    if (!video) return;
    if (id) video.poster = url(id);
    else video.removeAttribute("poster");
  }
  const readLink = setupSource(file, {category}, entry, refresh);
  form.onsubmit = event => applyItem(event, {entry, kind, page, placement, readLink,
    cover: $("#cover-choice").hidden ? "" : cover});
  item.showModal();
  item.scrollTop = 0;
}

// Published SVG files can also be opened as standalone documents. Accept static
// drawings with local references only, and serialize just the validated root.
function prepareIcon(bytes) {
  const invalid = new Error("Choose a static SVG icon without scripts, embedded content or external links.");
  const source = new TextDecoder("utf-8", {fatal: true}).decode(bytes);
  if (/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(source)) throw invalid;
  const doc = new DOMParser().parseFromString(source, "image/svg+xml");
  const root = doc.documentElement;
  if (root.localName !== "svg" || root.namespaceURI !== "http://www.w3.org/2000/svg") throw invalid;
  const allowed = new Set([
    "svg", "g", "defs", "title", "desc", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon",
    "symbol", "use", "text", "tspan", "textPath", "clipPath", "mask", "marker", "pattern", "style",
    "linearGradient", "radialGradient", "stop", "filter", "feGaussianBlur", "feOffset", "feFlood",
    "feColorMatrix", "feComposite", "feBlend", "feMerge", "feMergeNode", "feDropShadow",
  ]);
  const external = value => /@|\\|\/\*|url\s*\((?!\s*['"]?#)/i.test(value);
  for (const node of doc.querySelectorAll("*")) {
    if (node.namespaceURI !== root.namespaceURI || !allowed.has(node.localName)) throw invalid;
    if (node.localName === "style" && external(node.textContent)) throw invalid;
    for (const {localName, value} of node.attributes) {
      if (/^(on|base$|src$)/i.test(localName) || (localName === "href" && !value.startsWith("#")) ||
          external(value)) throw invalid;
    }
  }
  return new Blob([new XMLSerializer().serializeToString(root)], {type: "image/svg+xml"});
}

async function prepareMedia(file, type) {
  if (!file.size || file.size > uploadLimitMB * 1024 * 1024) {
    throw new Error("Choose a non-empty file up to " + uploadLimitMB + " MB.");
  }
  const group = mediaGroup({type, path: file.name});
  const fullFile = group === "icon" || (type === "other" && !/\.pdf$/i.test(file.name));
  const bytes = new Uint8Array(await (fullFile ? file : file.slice(0, 128)).arrayBuffer());
  if (!type || mediaType(file.name) !== type || !matchesFormat(file.name, bytes)) {
    throw new Error("Choose a supported file that matches its extension.");
  }
  if (type !== "image") return file;
  if (group === "icon") return prepareIcon(bytes);
  const image = await createImageBitmap(file);
  if (group === "animated") {
    image.close();
    return file.slice(0, file.size, "image/gif");
  }
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 2560 / Math.max(image.width, image.height));
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const output = await new Promise(resolve => canvas.toBlob(resolve, "image/webp", .92));
  if (output?.type !== "image/webp") throw new Error("This browser cannot export WebP. Try a recent Chrome or Edge browser.");
  return output;
}

function uniqueId(title) {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 48).replace(/^-|-$/g, "");
  return (slug || "item") + "-" + crypto.randomUUID().slice(0, 8);
}

function uploadedWork(file, blob, title) {
  const type = mediaType(file.name);
  const id = uniqueId(title);
  const extension = blob.type === "image/webp" && type === "image" ? "webp" : file.name.split(".").pop().toLowerCase();
  return {
    id, type, title, path: mediaFilePath(type, id + "." + extension),
    uploadedAt: new Date().toISOString(), fileName: file.name,
    fileModifiedAt: new Date(file.lastModified).toISOString(),
  };
}

const uploadDialog = $("#selector-upload");
const uploadForm = $("#selector-upload form");
uploadDialog.onclose = () => {
  if (uploadDialog.open) return;
  clearSample(uploadForm);
  uploadForm.reset();
};
$("#selector-add").onclick = () => {
  const {group, type, choose, resume} = selection;
  const {file, title, date, description, alt} = uploadForm.elements;
  const error = uploadForm.querySelector(".error");
  const submit = uploadForm.querySelector(".primary");
  uploadForm.reset();
  error.textContent = "";
  let suggestedTitle = "";
  const readLink = setupSource(file, selection, null, (actual, upload) => {
    error.textContent = "";
    const name = upload?.name || "";
    alt.closest("label").hidden = alt.disabled = actual !== "image";
    const nextTitle = name.replace(/\.[^.]+$/, "");
    if (!title.value || title.value === suggestedTitle) title.value = nextTitle;
    suggestedTitle = nextTitle;
  });
  submit.disabled = false;
  uploadForm.onsubmit = async event => {
    event.preventDefault();
    const action = uploadForm.onsubmit;
    const link = readLink();
    const input = file.files[0];
    const actual = link?.type || mediaType(input.name);
    if (resume && !isResumeFile({type: actual, path: input.name})) {
      error.textContent = "Choose a PDF file for your resume.";
      return;
    }
    if ((type && actual !== type) || (group && mediaGroup(link || {type: actual, path: input.name}) !== group)) {
      error.textContent = "Choose a file of the selected media type.";
      return;
    }
    if (!title.value.trim() || (!alt.disabled && !alt.value.trim())) {
      error.textContent = "Fill out all required fields.";
      return;
    }
    submit.disabled = true;
    try {
      const blob = !link && await prepareMedia(input, actual);
      if (!uploadDialog.open || action !== uploadForm.onsubmit || file.files[0] !== input) return;
      const work = newMedia(input, blob, link, title.value.trim());
      if (date.value.trim()) work.date = date.value.trim();
      const text = description.value.trim();
      if (text) work.description = text;
      if (!alt.disabled) work.alt = alt.value.trim();
      draft.media.push(work);
      changed();
      renderList();
      uploadDialog.close();
      selector.close();
      choose(work);
    } catch (reason) {
      if (action === uploadForm.onsubmit) error.textContent = reason.message || "Could not read the file.";
    } finally {
      if (action === uploadForm.onsubmit) submit.disabled = false;
    }
  };
  uploadDialog.showModal();
};

async function applyItem(event, {entry, kind, page, placement, cover, readLink}) {
  event.preventDefault();
  const values = {};
  const error = $("#item .error");
  error.textContent = "";
  for (const input of form.querySelectorAll("[name]:enabled")) {
    values[input.name] = input.value.trim();
    if (input.required && !values[input.name]) {
      error.textContent = "Fill out all required fields.";
      input.focus();
      return;
    }
  }
  const {title, description, category} = values;
  values.cover = cover;
  const file = !field("file").disabled && field("file").files[0];
  const type = entry?.type || (file && mediaType(file.name));
  const submit = $("#entry .primary");
  const action = form.onsubmit;
  submit.disabled = true;
  try {
    const link = readLink();
    const media = file && await prepareMedia(file, type);
    if (!item.open || form.onsubmit !== action) return;
    if (kind === "category") {
      const target = entry || (page.categories[uniqueId(title)] = {});
      Object.assign(target, {title, description});
    } else {
      const work = entry || newMedia(file, media, link, title);
      if (entry && link) work.path = link.path;
      work.title = title;
      for (const key of ["date", "alt", "medium", "description", "cover"]) {
        if (values[key]) work[key] = values[key];
        else delete work[key];
      }
      if (!entry) {
        draft.media.push(work);
        if (!libraryView.items([work]).length) libraryView.setFilter("");
      }
      if (placement) {
        if (category) placement.category = category;
        else delete placement.category;
      }
    }
    item.close();
    changed();
    renderList();
  } catch (reason) {
    error.textContent = reason.message || "Could not read the file.";
  } finally {
    submit.disabled = false;
  }
}

const preview = $("#preview-dialog");
const frame = $("iframe");
$("#preview").onclick = () => {
  if (!validDetails()) return;
  const tab = (currentPage() || landingPage(draft.pages)).id;
  frame.onload = () => {
    if (!preview.open) return;
    const media = new Map([...published, ...uploads]);
    frame.contentWindow.postMessage({type: "portfolio-preview", draft, uploads: media}, location.protocol === "file:" ? "*" : location.origin);
  };
  frame.src = "../index.html?preview#" + tab;
  preview.showModal();
};
preview.onclose = () => {
  frame.onload = null;
  frame.removeAttribute("src");
};

const send = $("#send");
const token = $("#token");
const progress = $("#progress");
const publishForm = $("#publish-form");
const confirmPublish = $("#send .primary");
const closePublish = $("#send [data-close]");
const publishResult = $("#publish-result");
const repository = pagesRepository(location);
let publishing = false;
const help = $("#help");
const publishHelp = help.cloneNode(true);
publishHelp.id = "publish-help";
$("#send footer").prepend(publishHelp);
help.onclick = publishHelp.onclick = () => {
  if (send.open) send.close();
  $("#guide").showModal();
};
$("#publish").onclick = () => {
  if (!repository) return $("#guide").showModal();
  if (!validDetails()) return;
  publishForm.hidden = confirmPublish.hidden = !dirty;
  closePublish.textContent = dirty ? "Cancel" : "Close";
  closePublish.className = "outline";
  publishResult.textContent = "";
  progress.textContent = "";
  $("#destination").textContent = !dirty ? "No unpublished changes." :
    "This will commit your catalog and new files, effectively updating your portfolio website.";
  $("#repository-name").textContent = repository;
  $("#publish-repository").hidden = $("#visibility").hidden = !dirty;
  send.showModal();
};
send.onclose = () => { token.value = ""; };
publishForm.onsubmit = async event => {
  event.preventDefault();
  if (publishing || publishForm.hidden) return;
  publishing = true;
  const secret = token.value.trim();
  token.value = "";
  publishForm.hidden = confirmPublish.hidden = true;
  publishHelp.disabled = closePublish.disabled = true;
  publishResult.textContent = "";
  $("#destination").textContent = "";
  try {
    const sha = await publishPortfolio({
      token: secret, original, draft, uploads,
      status: message => { progress.textContent = message; },
    });
    original = structuredClone(draft);
    for (const [path, file] of uploads) published.set(path, file);
    uploads.clear();
    changed();
    progress.textContent = "";
    publishResult.className = "success";
    publishResult.textContent = "Success!";
    $("#destination").textContent = "Changes committed. GitHub Pages may take a few minutes to update.";
    const link = document.createElement("a");
    link.href = "https://github.com/" + repository + "/actions";
    link.textContent = "Check deployment for " + sha.slice(0, 7);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    progress.append(link);
    closePublish.textContent = "Done";
    closePublish.className = "primary";
  } catch (error) {
    progress.textContent = "";
    publishResult.className = "error";
    publishResult.textContent = "Failure!";
    $("#destination").textContent = error.message;
    publishForm.hidden = confirmPublish.hidden = false;
  } finally {
    publishing = false;
    publishHelp.disabled = closePublish.disabled = false;
  }
};
for (const dialog of document.querySelectorAll("dialog")) {
  dialog.querySelector("[data-close]").onclick = () => dialog.close();
  dialog.oncancel = event => { if (publishing) event.preventDefault(); };
  dialog.onclick = event => {
    if (event.target !== dialog || publishing) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  };
}
updateLogo();
updateResume();
renderNav();
renderPageSettings();
selectSection(section);
changed();
