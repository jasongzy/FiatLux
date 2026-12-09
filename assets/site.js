"use strict";

function initShowcases(projectVideo) {
  const options = document.querySelectorAll(".showcase-option");
  const clip = document.querySelector("#showcase-video");
  const toggle = document.querySelector("#showcase-toggle");
  const label = document.querySelector("#play-label");
  const directLink = document.querySelector("#showcase-link");
  const caption = document.querySelector("#showcase-caption");
  const lightgramLabel = document.querySelector(".gram-tag");
  const probePairs = document.querySelectorAll(".light-probes");
  let selected = document.querySelector(".showcase-option[aria-current]");

  function updatePlaybackLabel() {
    toggle.classList.toggle("is-playing", !clip.paused);
    label.textContent = clip.paused ? "Play clip" : "Pause clip";
  }

  function updateDetails() {
    const title = selected.querySelector("strong").textContent;
    clip.setAttribute("aria-label", title + ". Synchronized source, lightgram, and relit output");
    clip.poster = selected.dataset.poster;
    caption.textContent = selected.dataset.caption;
    const note = selected.dataset.lightgramNote;
    lightgramLabel.textContent = note ? `Lightgram (${note})` : "Lightgram";
    for (const pair of probePairs) pair.hidden = pair.id !== selected.dataset.probes;
    directLink.href = selected.href;
    directLink.hidden = true;
    toggle.hidden = false;
    updatePlaybackLabel();
  }

  function showDirectLink() {
    toggle.hidden = true;
    directLink.hidden = false;
  }

  const firstView = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      firstView.disconnect();
      if (projectVideo.paused) playClip();
    }
  });

  async function playClip() {
    firstView.disconnect();
    projectVideo.pause();
    const choice = selected;
    if (clip.src !== choice.href) clip.src = choice.href;
    try {
      await clip.play();
    } catch (error) {
      if (choice !== selected || error.name === "AbortError") return;
      updatePlaybackLabel();
      if (error.name !== "NotAllowedError") showDirectLink();
    }
  }

  for (const option of options) {
    option.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (option === selected) return;
      clip.pause();
      selected.removeAttribute("aria-current");
      selected = option;
      selected.setAttribute("aria-current", "true");
      updateDetails();
      playClip();
    });
  }

  toggle.addEventListener("click", () => {
    if (clip.paused) playClip();
    else clip.pause();
  });
  clip.addEventListener("playing", updatePlaybackLabel);
  clip.addEventListener("pause", updatePlaybackLabel);
  clip.addEventListener("error", () => {
    if (clip.currentSrc === selected.href && clip.error) showDirectLink();
  });
  projectVideo.addEventListener("play", () => clip.pause());
  updateDetails();
  firstView.observe(clip);
}

function initChapters(video) {
  const group = document.querySelector(".chapters");
  const chapters = [...group.querySelectorAll("button[data-time]")];
  const fallback = video.querySelector('source[type="video/mp4"]');
  let pendingTime = null;
  let activeChapter;
  let wantsPlayback = false;

  function seekWhenReady() {
    if (pendingTime !== null && video.readyState >= HTMLMediaElement.HAVE_METADATA) {
      video.currentTime = pendingTime;
    }
  }

  function playVideo() {
    wantsPlayback = true;
    video.play().catch((error) => {
      if (error.name === "NotAllowedError") {
        wantsPlayback = false;
        if (video.readyState === HTMLMediaElement.HAVE_NOTHING) video.preload = "metadata";
      }
    });
  }

  for (const chapter of chapters) {
    chapter.addEventListener("click", () => {
      pendingTime = Number(chapter.dataset.time);
      seekWhenReady();
      playVideo();
    });
  }
  video.addEventListener("loadedmetadata", seekWhenReady);
  video.addEventListener("seeked", () => {
    if (!video.seeking) pendingTime = null;
  });
  video.addEventListener("play", () => {
    wantsPlayback = true;
  });
  video.addEventListener("pause", () => {
    if (!video.error) wantsPlayback = false;
  });
  video.addEventListener("error", () => {
    if (video.src === fallback.src || video.currentSrc === fallback.src) return;
    pendingTime ??= video.currentTime;
    video.src = fallback.src;
    if (wantsPlayback) playVideo();
  });
  video.addEventListener("timeupdate", () => {
    const current = chapters.findLast(
      (chapter) => Number(chapter.dataset.time) <= video.currentTime,
    );
    if (current === activeChapter) return;
    activeChapter?.removeAttribute("aria-current");
    current?.setAttribute("aria-current", "time");
    activeChapter = current;
  });
  group.hidden = false;
}

function initCitation() {
  const button = document.querySelector("#copy-citation");
  const entry = document.querySelector("#citation-entry");
  let resetLabel;

  button.addEventListener("click", async () => {
    clearTimeout(resetLabel);
    try {
      await navigator.clipboard.writeText(entry.textContent);
      button.textContent = "Copied";
    } catch {
      const selection = window.getSelection();
      selection.selectAllChildren(entry);
      if (document.execCommand("copy")) {
        selection.removeAllRanges();
        button.textContent = "Copied";
      } else {
        button.textContent = "Copy selected text";
      }
    }
    resetLabel = setTimeout(() => {
      button.textContent = "Copy BibTeX";
    }, 2500);
  });
  button.hidden = false;
}

function initContact() {
  const overlay = document.querySelector(".contact-overlay");
  const dialog = document.querySelector("#contact-dialog");
  const trigger = document.querySelector('[aria-controls="contact-dialog"]');
  const close = dialog.querySelector(".dialog-close");
  const background = [...document.body.children].filter((element) => element !== overlay);
  dialog.append(document.querySelector(".footer-contact").cloneNode(true));
  const email = dialog.querySelector("a");

  function setOpen(open) {
    overlay.hidden = !open;
    for (const element of background) element.inert = open;
    (open ? close : trigger).focus({ preventScroll: true });
  }

  trigger.addEventListener("click", (event) => {
    event.preventDefault();
    setOpen(true);
  });
  close.addEventListener("click", () => setOpen(false));
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) setOpen(false);
  });
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setOpen(false);
    if (event.key !== "Tab") return;
    const edge = event.shiftKey ? close : email;
    if (document.activeElement === edge) {
      event.preventDefault();
      (event.shiftKey ? email : close).focus();
    }
  });
}

const projectVideo = document.querySelector("#project-video");
initShowcases(projectVideo);
initChapters(projectVideo);
initCitation();
initContact();
