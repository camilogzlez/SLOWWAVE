import { Carousel } from "bootstrap";

// Category, subcategory and project pages open on the carousel, laid over a faded
// copy of the grid; the grid is one click away. Picking a grid thumbnail jumps the
// carousel to that photo by swapping the .active class directly (Bootstrap reads the
// active slide from the DOM, so its own controls keep working from there).
const initGallery = () => {
  // <html> survives Turbolinks visits, so clear the scroll lock from the last page.
  document.documentElement.classList.remove("gallery-carousel-open");

  document.querySelectorAll(".photo-gallery").forEach((gallery) => {
    const carouselEl = gallery.querySelector(".carousel");
    const items = carouselEl.querySelectorAll(".carousel-item");
    const counter = gallery.querySelector(".gallery-counter-current");
    const zoomButton = gallery.querySelector(".gallery-zoom");

    // Only fetch the photos around the one on screen, so a visit doesn't
    // download the whole set from Cloudinary.
    const loadAround = (index) => {
      [index - 1, index, index + 1].forEach((i) => {
        const img = items[(i + items.length) % items.length]?.querySelector("img[loading='lazy']");
        if (img) img.loading = "eager";
      });
    };

    const showSlide = (index) => {
      items.forEach((item, i) => item.classList.toggle("active", i === index));
      counter.textContent = index + 1;
      loadAround(index);
    };

    // Zoom doubles the photo in place and swaps in the uploaded file for detail;
    // dragging pans, and paging is off until the visitor zooms back out.
    const ZOOM = 2.5;
    let zoomed = null;

    const placeZoom = () => {
      const { img, x, y } = zoomed;
      const limitX = (img.offsetWidth * (ZOOM - 1)) / 2;
      const limitY = (img.offsetHeight * (ZOOM - 1)) / 2;
      zoomed.x = Math.max(-limitX, Math.min(limitX, x));
      zoomed.y = Math.max(-limitY, Math.min(limitY, y));
      img.style.transform = `translate(${zoomed.x}px, ${zoomed.y}px) scale(${ZOOM})`;
    };

    const zoomOut = () => {
      if (!zoomed) return;
      zoomed.img.style.transform = "";
      zoomed = null;
      gallery.classList.remove("is-zoomed");
      zoomButton.setAttribute("aria-pressed", "false");
      if (gallery.dataset.view === "carousel") Carousel.getOrCreateInstance(carouselEl).cycle();
    };

    const zoomIn = () => {
      const img = carouselEl.querySelector(".carousel-item.active img");
      if (img.dataset.zoomSrc && img.src !== img.dataset.zoomSrc) img.src = img.dataset.zoomSrc;
      zoomed = { img, x: 0, y: 0 };
      placeZoom();
      gallery.classList.add("is-zoomed");
      zoomButton.setAttribute("aria-pressed", "true");
      Carousel.getOrCreateInstance(carouselEl).pause();
    };

    zoomButton.addEventListener("click", () => (zoomed ? zoomOut() : zoomIn()));

    // While zoomed, pointer events stop here so Bootstrap's swipe doesn't page while panning.
    items.forEach((item) => {
      const img = item.querySelector("img");
      let drag = null;
      img.addEventListener("pointerdown", (event) => {
        if (!zoomed || zoomed.img !== img) return;
        event.stopPropagation();
        drag = { startX: event.clientX - zoomed.x, startY: event.clientY - zoomed.y };
        img.setPointerCapture(event.pointerId);
      });
      img.addEventListener("pointermove", (event) => {
        if (!drag || !zoomed) return;
        event.stopPropagation();
        zoomed.x = event.clientX - drag.startX;
        zoomed.y = event.clientY - drag.startY;
        placeZoom();
      });
      ["pointerup", "pointercancel"].forEach((type) => {
        img.addEventListener(type, (event) => {
          if (!drag) return;
          event.stopPropagation();
          drag = null;
        });
      });
    });

    const showView = (view) => {
      zoomOut();
      gallery.dataset.view = view;
      document.documentElement.classList.toggle("gallery-carousel-open", view === "carousel");
      const carousel = Carousel.getOrCreateInstance(carouselEl);
      view === "grid" ? carousel.pause() : carousel.cycle();
    };

    carouselEl.addEventListener("slide.bs.carousel", (event) => {
      counter.textContent = event.to + 1;
      loadAround(event.to);
    });

    // Left/right arrow keys page through the carousel while it is open; Escape zooms
    // out, or else shows the grid.
    document.addEventListener("keydown", (event) => {
      if (gallery.dataset.view !== "carousel" || !gallery.isConnected) return;
      if (event.target.closest("input, textarea, select")) return;
      if (zoomed) {
        if (event.key === "Escape") zoomOut();
        return;
      }
      const carousel = Carousel.getOrCreateInstance(carouselEl);
      if (event.key === "ArrowLeft") carousel.prev();
      if (event.key === "ArrowRight") carousel.next();
      if (event.key === "Escape") showView("grid");
    });

    gallery.querySelectorAll("[data-show-view]").forEach((button) => {
      button.addEventListener("click", () => showView(button.dataset.showView));
    });

    gallery.querySelectorAll("[data-slide-to]").forEach((thumb) => {
      thumb.addEventListener("click", () => {
        showSlide(parseInt(thumb.dataset.slideTo, 10));
        showView("carousel");
      });
    });

    showView(gallery.dataset.view);
  });
};

export { initGallery };
