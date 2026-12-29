"use strict";

// The editor and portfolio accept the same usernames and profile links.
const socialNetworks = {
  linkedin: {label: "LinkedIn", host: "linkedin.com", prefix: "in/"},
  github: {label: "GitHub", host: "github.com"},
  facebook: {label: "Facebook", host: "facebook.com"},
  instagram: {label: "Instagram", host: "instagram.com"},
  tiktok: {label: "TikTok", host: "tiktok.com", prefix: "@"},
  x: {label: "X", host: "x.com", icon: "twitter-x"},
};

function phoneLink(value) {
  const number = value.trim().replace(/[\s().-]/g, "");
  return /^\+?\d+$/.test(number) ? "tel:" + number : null;
}

function socialProfile(key, value) {
  const {label, host, prefix = "", icon = key} = socialNetworks[key];
  let username = value.trim();
  let pathPrefix = prefix;
  if (username.includes("/")) {
    let url;
    try {
      url = new URL(/^https?:\/\//i.test(username) ? username : "https://" + username);
    } catch {
      return null;
    }
    const domain = url.hostname.replace(/^www\./, "");
    if (domain !== host && !(key === "x" && domain === "twitter.com")) return null;
    const parts = url.pathname.split("/").filter(Boolean);
    if (key === "linkedin" && ["in", "company", "school"].includes(parts[0])) {
      pathPrefix = parts.shift() + "/";
    }
    if (parts.length !== 1) return null;
    if (key === "facebook" && parts[0] === "profile.php") {
      username = url.searchParams.get("id") || "";
      if (!/^\d+$/.test(username)) return null;
      pathPrefix = "profile.php?id=";
    } else {
      try {
        username = decodeURIComponent(parts[0]);
      } catch {
        return null;
      }
    }
  }
  username = username.replace(/^@/, "");
  if (!/^[\p{L}\p{M}\p{N}_.-]+$/u.test(username) || /^\.+$/.test(username)) return null;
  return {label, icon, username, href: "https://" + host + "/" + pathPrefix + encodeURIComponent(username)};
}

function socialLinks(profile) {
  return Object.keys(socialNetworks).map(key => socialProfile(key, profile[key] || "")).filter(Boolean);
}
