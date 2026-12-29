"use strict";

// Preview the same site with a temporary catalog and local, unpublished media.
if (window.parent !== window && location.search === "?preview") {
  window.addEventListener("message", function receiveDraft(event) {
    const local = location.protocol === "file:" && event.origin === "null";
    if (event.source !== window.parent || (!local && event.origin !== location.origin) ||
        event.data?.type !== "portfolio-preview") return;
    window.removeEventListener("message", receiveDraft);
    renderPortfolio(event.data.draft, event.data.uploads);
  });
} else {
  renderPortfolio(portfolio);
}

function renderPortfolio(portfolio, uploads = new Map()) {
  const urls = new Map();
  for (const [path, file] of uploads) urls.set(path, URL.createObjectURL(file));
  const mediaPath = path => urls.get(path) || path;
  const byId = new Map(portfolio.media.map(item => [item.id, item]));
  const imagePath = id => {
    const path = byId.get(id).path;
    return driveFile(path)?.thumbnail || mediaPath(path);
  };
  const find = selector => document.querySelector(selector);
  const all = selector => document.querySelectorAll(selector);
  const clone = selector => find(selector).content.firstElementChild.cloneNode(true);

  renderLogo(portfolio.logo, imagePath);
  find("#photo").src = imagePath(portfolio.photo);
  find("#role").textContent = portfolio.role;
  find("#role").hidden = !portfolio.role;
  find("#about").textContent = portfolio.about;
  const resume = byId.get(portfolio.resume);
  if (isResumeFile(resume)) {
    const download = find("#resume-download");
    download.href = mediaPath(resume.path);
    download.download = mediaDownloadName(resume);
    download.hidden = false;
  }
  find("#location").textContent = portfolio.location;
  find(".location").hidden = !portfolio.location;
  find("#email").href = "mailto:" + portfolio.email;
  find("#email span").textContent = portfolio.email;
  const phone = phoneLink(portfolio.phone || "");
  if (phone) {
    find("#phone").href = phone;
    find("#phone span").textContent = portfolio.phone;
    find("#phone").hidden = false;
  }
  const socials = socialLinks(portfolio);
  find("#socials").hidden = !socials.length;
  for (const {label, icon, username, href} of socials) {
    const link = clone("#social-link");
    link.href = href;
    link.title = label + " · @" + username;
    link.setAttribute("aria-label", link.title);
    link.querySelector("img").src = "assets/core/icons/contact/" + icon + ".svg";
    if (socials.length === 1) {
      const handle = document.createElement("span");
      handle.textContent = "@" + username;
      link.append(handle);
    }
    find("#socials").append(link);
  }

  const home = clone("#home-navigation");
  for (const page of homePages(portfolio.pages)) {
    const card = clone("#home-card");
    card.href = "#" + page.id;
    card.setAttribute("aria-controls", "page-" + page.id);
    card.querySelector("strong").append(pageIcon(page.icon, imagePath), homeCardTitle(page));
    const cover = card.querySelector(".card-cover");
    const fallback = () => cover.replaceChildren(pageIcon(page.icon, imagePath));
    if (page.cover && byId.has(page.cover)) {
      const image = new Image();
      image.alt = "";
      image.onerror = fallback;
      image.src = imagePath(page.cover);
      cover.append(image);
    } else fallback();
    home.append(card);
  }
  const nav = find("header nav");
  const menu = find("#page-menu");
  const menuButton = find("#menu-button");
  const landing = landingPage(portfolio.pages);
  find(".brand").href = "#" + landing.id;
  const pages = portfolio.pages.map(page => {
    const { id, title, icon, inHeader, description } = page;
    const section = clone("#section");
    section.id = "page-" + id;
    section.setAttribute("aria-label", title);
    const heading = section.querySelector("h1");
    heading.prepend(sectionTitle(page) + " ");
    if (showSectionIcon(page)) heading.prepend(pageIcon(icon, imagePath));
    section.querySelector(".section-intro p").textContent = description;
    const link = document.createElement("a");
    link.href = "#" + id;
    link.setAttribute("aria-controls", section.id);
    link.append(pageIcon(icon, imagePath), title);
    if (inHeader) nav.append(link);
    if (page === landing && home.childElementCount) {
      section.querySelector(".section-intro").after(home);
    }
    find("main").append(section);
    return { page, link, section };
  });

  // Move the same links into the dialog so ordering and active state stay in sync.
  menuButton.hidden = !nav.childElementCount;
  menuButton.onclick = () => {
    menu.querySelector(".menu-panel").append(nav);
    menuButton.setAttribute("aria-expanded", "true");
    menu.showModal();
    (nav.querySelector("[aria-current]") || nav.firstElementChild).focus();
  };
  menu.onclose = () => {
    menuButton.before(nav);
    menuButton.setAttribute("aria-expanded", "false");
    if (!menuButton.getClientRects().length) {
      (nav.querySelector("[aria-current]") || nav.firstElementChild).focus();
    }
  };
  window.addEventListener("resize", () => {
    if (menu.open && !menuButton.getClientRects().length) menu.close();
  });

  function switchSection() {
    if (menu.open) menu.close();
    const current = pages.find(page => page.link.hash === location.hash) || pages.find(({page}) => page === landing);
    document.title = portfolio.name + " — " + current.page.title;
    for (const { link, section } of pages) {
      section.hidden = section !== current.section;
      if (link === current.link) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    find("main").scrollTop = 0;
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", switchSection);
  for (const link of all("header a, .home-links a")) {
    link.onclick = () => {
      if (menu.open) menu.close();
      if (link.hash === location.hash) switchSection();
    };
  }
  switchSection();

  const viewer = find("#viewer");
  const video = viewer.querySelector("video");
  const videoLink = find("#video-file");
  const drivePreview = find("#drive-preview");
  const originalLink = find("#original-link");
  const trackInfo = find("#track-info");
  for (const dialog of [viewer, trackInfo, menu]) {
    dialog.querySelector(".close").onclick = () => dialog.close();
    dialog.onclick = event => {
      if (event.target === dialog || event.target.matches(".art-layout")) dialog.close();
    };
  }
  function setDescription(selector, text) {
    const paragraph = find(selector);
    paragraph.textContent = text || "";
    paragraph.hidden = paragraph.previousElementSibling.hidden = !text;
  }
  function showMediaDate(container, work) {
    const date = container.querySelector(".media-date");
    date.textContent = work.date || "";
    date.hidden = !work.date;
  }
  let visibleArt = [];
  let position = 0;
  function stopVideo() {
    drivePreview.hidden = true;
    drivePreview.removeAttribute("src");
    video.pause();
    video.hidden = videoLink.hidden = true;
    video.removeAttribute("poster");
    if (video.hasAttribute("src")) {
      video.removeAttribute("src");
      video.load();
    }
  }
  viewer.onclose = stopVideo;
  video.onplay = () => tracks[active]?.audio.pause();
  video.onerror = () => {
    if (!video.hasAttribute("src")) return;
    video.hidden = true;
    videoLink.hidden = false;
  };
  function displayWork(index) {
    stopVideo();
    const count = visibleArt.length;
    position = (index + count) % count;
    const work = visibleArt[position];
    const image = viewer.querySelector("img");
    const drive = driveFile(work.path);
    originalLink.hidden = !isMediaLink(work.path);
    originalLink.href = work.path;
    originalLink.textContent = drive ? "Open in Google Drive ↗" : "Open Original ↗";
    image.hidden = Boolean(drive || work.type === "video");
    image.onerror = () => { if (isMediaLink(work.path)) image.hidden = true; };
    if (drive) {
      tracks[active]?.audio.pause();
      drivePreview.title = work.title + " · Google Drive";
      drivePreview.hidden = false;
      drivePreview.src = drive.preview;
    } else if (image.hidden) {
      video.hidden = false;
      video.setAttribute("aria-label", work.title);
      if (work.cover) video.poster = imagePath(work.cover);
      video.src = videoLink.href = mediaPath(work.path);
    } else {
      image.src = imagePath(work.id);
      image.alt = work.alt;
    }
    find("#work-title").textContent = work.title;
    find("#medium").textContent = work.medium || "";
    showMediaDate(viewer, work);
    setDescription("#work-description", work.description);
    viewer.querySelector("[aria-live]").scrollTop = 0;
    find("#work-position").textContent = (position + 1) + " / " + count;
    find(".navigation").hidden = count < 2;
  }
  find("#previous").onclick = () => displayWork(position - 1);
  find("#next").onclick = () => displayWork(position + 1);
  viewer.addEventListener("keydown", event => {
    if (event.target === video) return;
    if (event.key === "ArrowLeft") displayWork(position - 1);
    if (event.key === "ArrowRight") displayWork(position + 1);
  });

  function documentLink(work) {
    const link = clone("#document-link");
    link.href = mediaPath(work.path);
    link.querySelector("strong").textContent = work.title;
    showMediaDate(link, work);
    const action = link.querySelector(".file-action");
    if (isMediaLink(work.path)) {
      action.textContent = "Open Link ↗";
    } else {
      link.download = mediaDownloadName(work);
      action.textContent = "Download " + link.download.split(".").pop().toUpperCase();
    }
    return link;
  }

  function inGallery(work) {
    return work.type === "image" || work.type === "video" || Boolean(driveFile(work.path));
  }

  function tile(work, gallery, index) {
    const item = clone("#work");
    const image = item.querySelector("img");
    const isVideo = work.type === "video";
    const drive = driveFile(work.path);
    const artwork = isVideo && work.cover ? work.cover : (isVideo && !drive ? null : work.id);
    image.onerror = () => {
      image.onerror = null;
      if (isVideo) image.hidden = true;
      else {
        item.classList.add("document-link");
        image.src = find("#document-link").content.querySelector("img").src;
      }
    };
    if (index > 2) image.loading = "lazy";
    if (artwork) image.src = imagePath(artwork);
    image.hidden = !artwork;
    image.alt = work.alt || "";
    item.querySelector(".play-mark").toggleAttribute("hidden", !isVideo);
    item.querySelector("strong").textContent = work.title;
    item.querySelector(".medium").textContent = isVideo ? "Video" : work.medium || (drive ? "Google Drive" : "");
    item.onclick = () => {
      visibleArt = gallery;
      displayWork(gallery.indexOf(work));
      viewer.showModal();
    };
    return item;
  }

  // One player per assigned recording, even when it appears on multiple pages.
  const seek = find("#seek");
  const error = find("#error");
  const waveform = find(".waveform");
  let active = 0;
  const assigned = portfolio.pages.flatMap(page => pageMedia(page, byId));
  const recordings = [...new Set(assigned.filter(item => item.type === "audio"))];
  const tracks = recordings.map((track, index) => {
    const audio = new Audio();
    const rows = [];
    audio.preload = "metadata";
    audio.ondurationchange = () => {
      const length = formatTime(audio.duration);
      for (const row of rows) row.querySelector(".duration").textContent = length;
      if (trackInfo.open && trackInfo.dataset.index === String(index)) {
        find("#info-duration").textContent = length;
      }
      if (active === index) updateProgress();
    };
    audio.ontimeupdate = () => { if (active === index) updateProgress(); };
    audio.onplay = audio.onpause = updateButtons;
    for (const event of ["playing", "waiting", "pause", "ended", "error"]) {
      audio.addEventListener(event, () => {
        if (active === index) waveform.classList.toggle("playing", event === "playing" && !audio.paused);
      });
    }
    audio.onended = () => {
      if (active !== index) return;
      audio.currentTime = 0;
      if (index + 1 < tracks.length) playTrack(index + 1);
    };
    audio.src = mediaPath(track.path);
    return { ...track, audio, rows };
  });

  function audioRow(track) {
    const index = recordings.indexOf(track);
    const row = clone("#track");
    renderCover(row.querySelector(".cover"), index);
    row.querySelector("strong").textContent = track.title;
    row.querySelector(".track-icon").onclick = () => playTrack(index);
    row.querySelector(".info").setAttribute("aria-label", "About " + track.title);
    row.querySelector(".info").onclick = () => showTrackInfo(index);
    tracks[index].rows.push(row);
    return row;
  }

  function renderCover(tile, index) {
    tile.textContent = String(index + 1).padStart(2, "0");
    const { cover } = recordings[index];
    if (!cover) return;
    const image = new Image();
    image.alt = "";
    image.onerror = () => image.remove();
    image.src = imagePath(cover);
    tile.append(image);
  }
  function showTrackInfo(index) {
    const track = tracks[index];
    trackInfo.dataset.index = index;
    renderCover(find("#track-info .cover"), index);
    find("#info-title").textContent = track.title;
    showMediaDate(trackInfo, track);
    find("#info-duration").textContent = formatTime(track.audio.duration);
    setDescription("#track-description", track.description);
    trackInfo.showModal();
  }
  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "–:––";
    return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
  }
  function updateProgress() {
    const { audio } = tracks[active];
    const duration = audio.duration;
    seek.disabled = !Number.isFinite(duration) || duration <= 0;
    seek.max = seek.disabled ? 1 : duration;
    seek.value = audio.currentTime;
    seek.style.setProperty("--played", 100 * seek.valueAsNumber / seek.max + "%");
    seek.setAttribute("aria-valuetext", formatTime(audio.currentTime) + " of " + formatTime(duration));
    find("#elapsed").textContent = formatTime(audio.currentTime);
    find("#duration").textContent = formatTime(duration);
  }
  function updateButtons() {
    function label(button, track) {
      const playing = !track.audio.paused;
      button.setAttribute("aria-label", (playing ? "Pause " : "Play ") + track.title);
      button.querySelector("use").setAttribute("href", playing ? "#pause" : "#play");
      button.classList.toggle("playing", playing);
    }
    for (const track of tracks) for (const row of track.rows) label(row.querySelector(".track-icon"), track);
    label(find("#toggle"), tracks[active]);
  }
  function showTrack() {
    const track = tracks[active];
    waveform.classList.remove("playing");
    find(".now .info").setAttribute("aria-label", "About " + track.title);
    renderCover(find(".now .cover"), active);
    find("#track-title").textContent = track.title;
    updateProgress();
    updateButtons();
  }
  async function playTrack(index) {
    error.hidden = true;
    const previous = tracks[active].audio;
    if (index === active && !previous.paused) return previous.pause();
    if (index !== active) {
      previous.pause();
      previous.currentTime = 0;
      active = index;
      showTrack();
    }
    try {
      video.pause();
      await tracks[active].audio.play();
    } catch (reason) {
      if (reason.name === "AbortError" || active !== index) return;
      const link = document.createElement("a");
      link.href = tracks[active].audio.src;
      link.textContent = "Open audio file";
      error.replaceChildren("This recording couldn't play. ", link);
      error.hidden = false;
      updateButtons();
    }
  }

  for (const {page, section} of pages) {
    const group = section.querySelector(".filters");
    const list = section.querySelector(".media-list");
    const caption = section.querySelector(".category-description");
    const count = section.querySelector("h1 span");
    const items = pageMedia(page, byId);
    const gallery = [];
    const rows = items.map((work, index) => {
      const row = work.type === "audio" ? audioRow(work) :
        inGallery(work) ? tile(work, gallery, index) : documentLink(work);
      list.append(row);
      return row;
    });
    function select(key) {
      for (const button of group.children) button.setAttribute("aria-pressed", button.value === key);
      const visible = pageMedia(page, byId, key);
      gallery.splice(0, gallery.length, ...visible.filter(inGallery));
      const selected = new Set(visible);
      rows.forEach((row, index) => { row.hidden = !selected.has(items[index]); });
      count.textContent = items.length || page !== landing ? visible.length : "";
      caption.textContent = page.categories[key]?.description || "";
      caption.hidden = !caption.textContent;
    }
    group.setAttribute("aria-label", "Filter " + page.title);
    group.hidden = !Object.keys(page.categories).length;
    if (!group.hidden) {
      for (const [key, { title }] of Object.entries({ "": { title: "All" }, ...page.categories })) {
        const button = document.createElement("button");
        button.textContent = title;
        button.value = key;
        button.onclick = () => select(key);
        group.append(button);
      }
    }
    select("");
  }
  find(".player").hidden = !tracks.length;
  find(".player-area").hidden = !tracks.length && !isResumeFile(resume);
  if (tracks.length) showTrack();
  seek.oninput = () => {
    tracks[active].audio.currentTime = seek.valueAsNumber;
    updateProgress();
  };
  find(".now .info").onclick = () => showTrackInfo(active);
  find("#toggle").onclick = () => playTrack(active);
  find("#back").onclick = () => playTrack((active + tracks.length - 1) % tracks.length);
  find("#forward").onclick = () => playTrack((active + 1) % tracks.length);
  for (const name of all("[data-name]")) name.textContent = portfolio.name;
}
