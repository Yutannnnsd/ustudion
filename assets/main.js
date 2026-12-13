document.documentElement.classList.add("js");

const navItems = document.querySelectorAll("[data-category]");

const setActive = (target) => {
  navItems.forEach((item) => {
    item.classList.toggle("is-active", item.dataset.category === target);
  });
};

const clearActive = () => {
  navItems.forEach((item) => item.classList.remove("is-active"));
};

navItems.forEach((item) => {
  item.addEventListener("mouseenter", () => setActive(item.dataset.category));
  item.addEventListener("focus", () => setActive(item.dataset.category));
  item.addEventListener("blur", clearActive);
});

document.querySelector(".category-nav")?.addEventListener("mouseleave", clearActive);

const getTitleFromImagePath = (path) => {
  const fileName = decodeURIComponent(path.split("/").pop() || "");
  const withoutExtension = fileName.replace(/\.[^.]+$/, "");
  const spaced = withoutExtension
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return spaced;
};

document.querySelectorAll(".work-entry").forEach((entry) => {
  const image = entry.querySelector(".piece-image img");
  const title = entry.querySelector("[data-title-from='image'] .title-text");

  if (!image || !title) return;

  const generatedTitle = getTitleFromImagePath(image.getAttribute("src") || "");
  if (generatedTitle) {
    title.textContent = generatedTitle;
  }
});

const observeSoftReveal = (targets, options) => {
  if (!targets.length) return;

  if (!("IntersectionObserver" in window)) {
    targets.forEach((target) => target.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      entry.target.classList.toggle("is-visible", entry.isIntersecting);
    });
  }, options);

  targets.forEach((target, index) => {
    if (index === 0) {
      target.classList.add("is-visible");
    }
    observer.observe(target);
  });
};

observeSoftReveal(Array.from(document.querySelectorAll(".work-entry")), {
  root: null,
  rootMargin: "-14% 0px -14% 0px",
  threshold: 0.35,
});

const initGalleryScrollbar = (track) => {
  const slider = track.closest("[data-slider]");
  const scrollbar = slider?.querySelector("[data-slider-scrollbar]");
  const slides = Array.from(track.querySelectorAll(".detail-slide"));
  if (!scrollbar || slides.length < 2) return;

  let updatePending = false;

  const update = () => {
    const horizontal = getComputedStyle(track).scrollSnapType.startsWith("x");
    const maxScroll = track.scrollWidth - track.clientWidth;
    scrollbar.disabled = !horizontal || maxScroll <= 1;
    if (scrollbar.disabled) return;

    const origin = slides[0].offsetLeft;
    let current = 0;
    let distance = Infinity;
    slides.forEach((slide, index) => {
      const offset = Math.abs(track.scrollLeft - (slide.offsetLeft - origin));
      if (offset < distance) {
        current = index;
        distance = offset;
      }
    });

    scrollbar.value = String(current + 1);
    scrollbar.setAttribute("aria-valuetext", `${slides.length}枚中${current + 1}枚目`);
    const thumbSize = Math.max(
      28,
      scrollbar.clientWidth * (track.clientWidth / track.scrollWidth),
    );
    scrollbar.style.setProperty("--scrollbar-thumb-size", `${thumbSize}px`);
  };

  const queueUpdate = () => {
    if (updatePending) return;
    updatePending = true;
    window.requestAnimationFrame(() => {
      updatePending = false;
      update();
    });
  };

  scrollbar.addEventListener("input", () => {
    if (scrollbar.disabled) return;
    const index = Math.max(0, Math.min(slides.length - 1, Number(scrollbar.value) - 1));
    const left = slides[index].offsetLeft - slides[0].offsetLeft;
    track.classList.add("is-seeking");
    track.scrollTo({ left, behavior: "auto" });
    update();
    window.requestAnimationFrame(() => track.classList.remove("is-seeking"));
  });

  scrollbar.hidden = false;
  slider.classList.add("has-scrollbar");
  track.addEventListener("scroll", queueUpdate, { passive: true });
  window.addEventListener("resize", queueUpdate, { passive: true });
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(queueUpdate);
    observer.observe(track);
    observer.observe(scrollbar);
  }
  update();
};

document.querySelectorAll("[data-slider-track]").forEach((track) => {
  observeSoftReveal(Array.from(track.querySelectorAll(".detail-slide")), {
    root: track,
    rootMargin: "-10% 0px -10% 0px",
    threshold: 0.42,
  });
  initGalleryScrollbar(track);
});

if (window.location.protocol.startsWith("http")) {
  let currentSiteVersion = null;

  const checkForSiteUpdates = async () => {
    try {
      const response = await fetch(`/site-version.json?time=${Date.now()}`, {
        cache: "no-store",
      });
      if (!response.ok) return;

      const data = await response.json();
      if (!data.version) return;

      if (currentSiteVersion === null) {
        currentSiteVersion = data.version;
        return;
      }

      if (data.version !== currentSiteVersion) {
        window.location.reload();
      }
    } catch {
      // The static fallback can be opened without the Python server.
    }
  };

  checkForSiteUpdates();
  window.setInterval(checkForSiteUpdates, 1500);
}

