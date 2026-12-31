(() => {
  "use strict";
  // El día se interpreta en la zona horaria de quien abre la carta.
  const start = new Date(2026, 2, 7, 0, 0, 0);
  const byId = id => document.getElementById(id);
  const two = n => String(n).padStart(2, "0");
  function addMonths(date, count) {
    const first = new Date(date.getFullYear(), date.getMonth() + count, 1);
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    return new Date(first.getFullYear(), first.getMonth(),
      Math.min(date.getDate(), last), date.getHours(), date.getMinutes(), date.getSeconds());
  }
  function dayNumber(date) {
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
  }
  function updateTime() {
    const now = new Date();
    let months = 0, days = 0, hours = 0, minutes = 0, seconds = 0;
    if (now >= start) {
      months = (now.getFullYear() - start.getFullYear()) * 12 + now.getMonth() - start.getMonth();
      if (addMonths(start, months) > now) months--;
      const monthAnchor = addMonths(start, months);
      days = Math.max(0, dayNumber(now) - dayNumber(monthAnchor));
      const dayAnchor = new Date(monthAnchor);
      dayAnchor.setDate(dayAnchor.getDate() + days);
      if (dayAnchor > now) { days--; dayAnchor.setDate(dayAnchor.getDate() - 1); }
      const rest = Math.max(0, Math.floor((now - dayAnchor) / 1000));
      hours = Math.floor(rest / 3600);
      minutes = Math.floor(rest / 60) % 60;
      seconds = rest % 60;
    }
    const values = {years: Math.floor(months / 12), months: months % 12, days,
      hours: two(hours), minutes: two(minutes), seconds: two(seconds)};
    Object.entries(values).forEach(([id, value]) => { byId(id).textContent = value; });
    const next = new Date(now.getFullYear() + 1, 0, 1);
    const left = Math.max(0, Math.ceil((next - now) / 1000));
    const d = Math.floor(left / 86400);
    const h = Math.floor(left / 3600) % 24;
    const m = Math.floor(left / 60) % 60;
    const s = left % 60;
    byId("new-year-text").textContent =
      `Faltan ${d} d · ${two(h)} h · ${two(m)} min · ${two(s)} s para ${next.getFullYear()}`;
  }
  updateTime();
  setInterval(updateTime, 1000);

  const photos = window.RECUERDOS || [];
  const gallery = byId("gallery");
  const toggle = byId("gallery-toggle");
  const dialog = byId("lightbox");
  let expanded = false, current = 0, lastTrigger = null;
  const initial = 12;
  function renderGallery() {
    gallery.replaceChildren();
    const visible = expanded ? photos.length : Math.min(initial, photos.length);
    for (let i = 0; i < visible; i++) {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", `Abrir foto ${i + 1} de ${photos.length}`);
      const img = document.createElement("img");
      img.src = photos[i].src;
      img.alt = `${photos[i].label}, foto ${i + 1}`;
      img.loading = "lazy";
      img.decoding = "async";
      img.width = photos[i].width;
      img.height = photos[i].height;
      button.append(img);
      button.addEventListener("click", () => {
        current = i;
        lastTrigger = button;
        showPhoto();
        dialog.showModal();
      });
      gallery.append(button);
    }
    toggle.hidden = photos.length <= initial;
    toggle.textContent = expanded ? "Mostrar menos" : `Ver las ${photos.length} fotos`;
    toggle.setAttribute("aria-expanded", String(expanded));
  }
  function showPhoto() {
    const img = byId("large-photo");
    img.src = photos[current].src;
    img.alt = `${photos[current].label}, foto ${current + 1}`;
    byId("photo-caption").textContent = `${current + 1} / ${photos.length} · ${photos[current].label}`;
  }
  function move(delta) {
    current = (current + delta + photos.length) % photos.length;
    showPhoto();
  }
  toggle.addEventListener("click", () => {
    expanded = !expanded;
    renderGallery();
    if (!expanded) gallery.scrollIntoView({block: "start"});
  });
  byId("close").addEventListener("click", () => dialog.close());
  byId("prev").addEventListener("click", () => move(-1));
  byId("next").addEventListener("click", () => move(1));
  dialog.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
  });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right ||
        event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
  dialog.addEventListener("close", () => {
    if (lastTrigger && lastTrigger.isConnected) lastTrigger.focus({preventScroll: true});
  });
  let touchX = null;
  dialog.addEventListener("touchstart", e => { touchX = e.changedTouches[0].screenX; }, {passive: true});
  dialog.addEventListener("touchend", e => {
    if (touchX === null) return;
    const delta = e.changedTouches[0].screenX - touchX;
    if (Math.abs(delta) > 45) move(delta > 0 ? -1 : 1);
    touchX = null;
  }, {passive: true});
  renderGallery();
})();
