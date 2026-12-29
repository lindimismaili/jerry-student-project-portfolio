"use strict";

// Keep the filter in each document so it also works when opened from disk.
document.body.insertAdjacentHTML("afterbegin", `
  <svg class="icon-filters" aria-hidden="true">
    <filter id="page-icon-accent" color-interpolation-filters="sRGB">
      <feFlood/>
      <feComposite in2="SourceAlpha" operator="in"/>
    </filter>
  </svg>
`);

const defaultPageIcon = new URL("assets/core/icons/other/page.svg", document.currentScript.src).href;

function pageIcon(id, imagePath) {
  const icon = new Image();
  icon.alt = "";
  icon.className = "page-icon";
  icon.src = id ? imagePath(id) : defaultPageIcon;
  return icon;
}

function renderLogo(id, imagePath) {
  const src = imagePath(id);
  document.querySelector(".brand img").src = src;
  document.querySelector('link[rel="icon"]').href = src;
  return src;
}
