(() => {
  const spots = [
    { name: "Carcavelos", area: "Lisboa · Cascais", type: "beach", lat: 38.679, lon: -9.334 },
    { name: "Guincho", area: "Lisboa · Cascais", type: "beach", lat: 38.733, lon: -9.473 },
    { name: "Praia Grande", area: "Lisboa · Sintra", type: "beach", lat: 38.809, lon: -9.477 },
    { name: "São João da Caparica", area: "Caparica", type: "beach", lat: 38.666, lon: -9.253 },
    { name: "Praia do CDS", area: "Caparica", type: "beach", lat: 38.642, lon: -9.239 },
    { name: "Fonte da Telha", area: "Caparica", type: "beach", lat: 38.574, lon: -9.193 },
    { name: "São Lourenço", area: "Ericeira", type: "reef", lat: 39.002, lon: -9.421 },
    { name: "Coxos", area: "Ericeira", type: "reef", lat: 38.997, lon: -9.421 },
    { name: "Ribeira d’Ilhas", area: "Ericeira", type: "reef", lat: 38.983, lon: -9.420 },
    { name: "Praia do Sul", area: "Ericeira", type: "beach", lat: 38.957, lon: -9.419 },
    { name: "Foz do Lizandro", area: "Ericeira", type: "beach", lat: 38.939, lon: -9.421 },
    { name: "Santa Cruz", area: "Santa Cruz", type: "beach", lat: 39.132, lon: -9.385 },
    { name: "Praia Azul", area: "Santa Cruz", type: "beach", lat: 39.145, lon: -9.389 },
    { name: "Areia Branca", area: "Lourinhã", type: "beach", lat: 39.267, lon: -9.347 },
    { name: "Baleal", area: "Peniche", type: "beach", lat: 39.373, lon: -9.337 },
    { name: "Lagide", area: "Peniche", type: "reef", lat: 39.377, lon: -9.341 },
    { name: "Supertubos", area: "Peniche", type: "beach", lat: 39.335, lon: -9.357 },
    { name: "Praia do Norte", area: "Nazaré", type: "beach", lat: 39.610, lon: -9.083 },
    { name: "Buarcos", area: "Figueira da Foz", type: "beach", lat: 40.168, lon: -8.900 },
    { name: "Cabedelo", area: "Figueira da Foz", type: "beach", lat: 40.143, lon: -8.866 }
  ];
  spots.forEach(spot => { spot.saved = ["Carcavelos", "Ribeira d’Ilhas"].includes(spot.name); spot.wave = null; spot.period = null; spot.direction = null; spot.wind = null; spot.validAt = null; });
  let forecastFetchedAt = null;
  let selectedSpot = spots.find(s => s.name === "Ribeira d’Ilhas");
  let atlasMap = null;
  let mapMarkers = new Map();
  let loggedInDemo = false;
  const storageKey = "swell-atlas-demo-saved";
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(stored)) spots.forEach(spot => { spot.saved = stored.includes(spot.name); });
  } catch (_) { /* Keep the sample defaults when storage is unavailable. */ }

  const toast = document.getElementById("toast");
  let toastTimer;
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
  }
  function saveState() {
    try { localStorage.setItem(storageKey, JSON.stringify(spots.filter(s => s.saved).map(s => s.name))); } catch (_) {}
    renderSaved();
    document.getElementById("savedCount").textContent = spots.filter(s => s.saved).length;
  }
  function go(view) {
    document.querySelectorAll(".view").forEach(el => el.classList.toggle("active", el.id === `view-${view}`));
    document.querySelectorAll("[data-view]").forEach(el => el.classList.toggle("active", el.dataset.view === view));
    if (view === "saved") renderSaved();
    if (view === "map") { renderMapResults(currentFilter, document.getElementById("spotSearch").value); initAtlasMap(); }
    if (view === "spot") renderSpotDetail(selectedSpot);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  document.querySelectorAll("[data-view]").forEach(el => el.addEventListener("click", () => go(el.dataset.view)));

  function toggleSaved(name) {
    const spot = spots.find(item => item.name === name);
    if (!spot) return;
    spot.saved = !spot.saved;
    saveState();
    document.querySelectorAll(`[data-save="${CSS.escape(name)}"]`).forEach(btn => {
      btn.classList.toggle("saved", spot.saved);
      btn.textContent = spot.saved ? "♥" : "♡";
      btn.setAttribute("aria-label", `${spot.saved ? "Remove" : "Save"} ${name} ${spot.saved ? "from " : "to "}saved spots`);
    });
    document.querySelectorAll(".spot-card").forEach(card => {
      if (card.dataset.spot === name) {
        const button = card.querySelector(".save-button");
        if (button) { button.classList.toggle("saved", spot.saved); button.textContent = spot.saved ? "♥" : "♡"; }
      }
    });
    document.querySelectorAll(".save-detail").forEach(button => {
      button.classList.toggle("saved", spot.saved);
      button.textContent = spot.saved ? "♥" : "♡";
      button.setAttribute("aria-label", `${spot.saved ? "Remove" : "Save"} ${name} ${spot.saved ? "from " : "to "}saved spots`);
    });
    showToast(spot.saved ? `${name} added to saved spots` : `${name} removed from saved spots`);
  }
  function cardMarkup(spot) {
    const reading = spot.wave == null ? "—" : spot.wave.toFixed(1);
    const swell = spot.period == null ? "A aguardar dados" : `${directionName(spot.direction)} · ${Math.round(spot.period)} s`;
    return `<article class="spot-card ${spot.type === "reef" ? "spot-two" : "spot-one"}" data-spot="${spot.name}"><div class="spot-image"><span class="spot-type">${spot.type === "reef" ? "REEF BREAK" : "BEACH BREAK"}</span><button class="save-button ${spot.saved ? "saved" : ""}" data-save="${spot.name}" aria-label="${spot.saved ? "Remover" : "Guardar"} ${spot.name}">${spot.saved ? "♥" : "♡"}</button></div><div class="spot-card-body"><div><h3>${spot.name}</h3><p>${spot.area}</p></div><div class="wave-score">${reading} <small>m</small></div></div><div class="spot-card-foot"><span>〰 ${swell}</span><span>Open-Meteo</span></div></article>`;
  }
  function renderSaved() {
    const saved = spots.filter(s => s.saved);
    document.getElementById("savedGrid").innerHTML = saved.map(cardMarkup).join("");
    document.getElementById("savedEmpty").hidden = saved.length > 0;
    document.getElementById("savedGrid").hidden = saved.length === 0;
    document.getElementById("savedSummaryCount").textContent = `${saved.length} ${saved.length === 1 ? "spot" : "spots"} saved`;
    bindSpotCards();
  }
  function renderMapResults(filter = "all", query = "") {
    const filtered = spots.filter(s => (filter === "all" || (filter === "saved" ? s.saved : s.type === filter)) && `${s.name} ${s.area}`.toLowerCase().includes(query.toLowerCase()));
    document.getElementById("mapResults").innerHTML = filtered.length ? filtered.map(s => `<button class="map-result" data-map-spot="${s.name}"><span><b>${s.name}</b><small>${s.area} · previsão por modelo</small></span><em>${s.wave == null ? "—" : s.wave.toFixed(1) + " m"} →</em></button>`).join("") : `<p class="data-note">Não foram encontrados spots para esta pesquisa.</p>`;
    document.querySelectorAll("[data-map-spot]").forEach(button => button.addEventListener("click", () => { selectMapSpot(button.dataset.mapSpot); go("spot"); }));
    document.querySelectorAll(".map-pin").forEach(pin => {
      const spot = spots.find(s => s.name === pin.dataset.spot);
      pin.hidden = !filtered.includes(spot);
      pin.classList.toggle("selected", pin.dataset.spot === selectedMapSpot);
    });
    document.getElementById("mapResultsUpdated").textContent = "Previsão dos modelos marine · abre Terms & Conditions no perfil para hora da última consulta.";
    updateMapMarkers(filtered);
  }
  function bindSpotCards() {
    document.querySelectorAll(".spot-card").forEach(card => {
      card.onclick = event => {
        if (event.target.closest(".save-button")) return;
        selectedSpot = spots.find(s => s.name === card.dataset.spot) || selectedSpot;
        go("spot");
      };
    });
    document.querySelectorAll(".spot-card .save-button").forEach(button => button.onclick = event => {
      event.stopPropagation();
      toggleSaved(button.dataset.save || button.closest(".spot-card")?.dataset.spot);
    });
  }
  let selectedMapSpot = "Ribeira d’Ilhas";
  function selectMapSpot(name) {
    selectedMapSpot = name;
    selectedSpot = spots.find(s => s.name === name) || selectedSpot;
    document.querySelectorAll(".map-pin").forEach(pin => pin.classList.toggle("selected", pin.dataset.spot === name));
  }

  function initAtlasMap() {
    if (atlasMap || !window.L) return;
    atlasMap = L.map("atlasMap", { scrollWheelZoom: false }).setView([39.35, -9.27], 8);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(atlasMap);
    updateMapMarkers(spots);
    atlasMap.fitBounds(spots.map(s => [s.lat, s.lon]), { padding: [24, 24] });
    setTimeout(() => atlasMap.invalidateSize(), 100);
  }
  function updateMapMarkers(visibleSpots) {
    if (!atlasMap) return;
    const show = new Set(visibleSpots.map(s => s.name));
    for (const [name, marker] of mapMarkers) {
      if (!show.has(name)) { atlasMap.removeLayer(marker); mapMarkers.delete(name); }
    }
    visibleSpots.forEach(spot => {
      let marker = mapMarkers.get(spot.name);
      if (!marker) {
        marker = L.circleMarker([spot.lat, spot.lon], { radius: 8, color: "#F5EDE2", weight: 2, fillColor: "#FF7A5C", fillOpacity: .95 }).addTo(atlasMap);
        marker.bindPopup(`<b>${spot.name}</b><br>${spot.area}<br>Ondulação: ${spot.wave == null ? "—" : spot.wave.toFixed(1) + " m"}<br><a href="https://www.google.com/maps/dir/?api=1&destination=${spot.lat},${spot.lon}" target="_blank" rel="noreferrer">Obter direções ↗</a>`);
        marker.on("click", () => { selectMapSpot(spot.name); });
        mapMarkers.set(spot.name, marker);
      }
    });
  }

  function directionName(degrees) {
    if (degrees == null || !Number.isFinite(Number(degrees))) return "—";
    return ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(((Number(degrees) % 360) + 360) % 360 / 45) % 8];
  }
  function formatTime(value) {
    if (!value) return "—";
    return new Intl.DateTimeFormat("pt-PT", { timeZone: "Europe/Lisbon", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "short" }).format(new Date(value));
  }
  function renderSpotDetail(spot) {
    if (!spot) return;
    document.querySelector(".detail-cover h1").textContent = spot.name;
    document.querySelector(".detail-cover p").textContent = `${spot.area} · ${spot.type === "reef" ? "Reef break" : "Beach break"}`;
    document.querySelector(".detail-cover .tag").textContent = `PREVISÃO MARINE · ${spot.area.toUpperCase()}`;
    const values = [spot.wave == null ? "—" : `${spot.wave.toFixed(1)} <i>m</i>`, spot.period == null ? "—" : `${spot.period.toFixed(0)} <i>s</i>`, directionName(spot.direction), spot.totalWave == null ? "—" : `${spot.totalWave.toFixed(1)} <i>m</i>`];
    document.querySelectorAll(".conditions-grid .condition b").forEach((el, i) => { el.innerHTML = values[i]; });
    document.querySelectorAll(".conditions-grid .condition span").forEach(el => { el.textContent = spot.validAt ? `Válido ${formatTime(spot.validAt)}` : "A carregar previsão"; });
    document.querySelector(".detail-description").textContent = `${spot.name}, ${spot.area}. Dados de previsão marine para a célula oceânica mais próxima disponível; as condições locais podem variar.`;
    document.querySelector(".sample-callout span").textContent = spot.validAt ? `Previsão dos modelos marinhos via Open-Meteo. Consulta efetuada ${formatTime(forecastFetchedAt)}; previsão válida ${formatTime(spot.validAt)}. Não é uma medição em tempo real.` : "A previsão está a carregar. Não são medições em tempo real.";
    document.querySelector(".chart-heading h3").textContent = `${spot.name} · próximas horas`;
    document.querySelector(".chart-heading .sample-pill").textContent = spot.validAt ? "MODELO" : "A CARREGAR";
    const series = spot.waveSeries || [];
    const times = spot.waveTimes || [];
    const svg = document.querySelector(".chart svg");
    if (series.length && svg) {
      const max = Math.max(2, ...series.filter(Number.isFinite));
      const points = series.map((value, i) => `${(i / Math.max(1, series.length - 1) * 640).toFixed(1)},${(116 - value / max * 100).toFixed(1)}`).join(" ");
      svg.innerHTML = `<polyline points="${points}" fill="none" stroke="#FF7A5C" stroke-width="3" vector-effect="non-scaling-stroke"/>`;
      document.querySelector(".chart-times").innerHTML = [0, 6, 12, 18, 23].map(i => `<span>${times[i] ? new Date(times[i]).toLocaleTimeString("pt-PT", { timeZone: "Europe/Lisbon", hour: "2-digit", minute: "2-digit" }) : "—"}</span>`).join("");
    }
  }

  async function loadMarineForecast() {
    const url = new URL("https://marine-api.open-meteo.com/v1/marine");
    url.search = new URLSearchParams({
      latitude: spots.map(s => s.lat).join(","), longitude: spots.map(s => s.lon).join(","),
      current: "wave_height,wave_direction,wave_period,swell_wave_height,swell_wave_direction,swell_wave_period",
      hourly: "wave_height,wave_direction,wave_period,swell_wave_height,swell_wave_direction,swell_wave_period",
      forecast_hours: "24", timezone: "Europe/Lisbon", cell_selection: "sea"
    }).toString();
    const status = document.getElementById("forecastStatus");
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Open-Meteo ${response.status}`);
      const payload = await response.json();
      const results = Array.isArray(payload) ? payload : [payload];
      results.forEach((result, index) => {
        const spot = spots[index];
        if (!spot || !result.current) return;
        spot.wave = result.current.swell_wave_height ?? null;
        spot.totalWave = result.current.wave_height ?? null;
        spot.period = result.current.swell_wave_period ?? result.current.wave_period ?? null;
        spot.direction = result.current.swell_wave_direction ?? result.current.wave_direction ?? null;
        spot.validAt = result.current.time;
        const hours = result.hourly || {};
        const nowIndex = Math.max(0, hours.time?.indexOf(result.current.time) ?? 0);
        spot.waveSeries = hours.swell_wave_height || [];
        spot.waveTimes = hours.time || [];
        if (result.generationtime_ms != null) forecastFetchedAt = new Date();
      });
      const lead = document.querySelector(".hero-card .hero-copy");
      const featured = spots.find(s => s.name === "Ribeira d’Ilhas");
      if (featured) {
        lead.querySelector(".tag").innerHTML = '<span class="live-dot"></span> PREVISÃO DO MODELO';
        lead.querySelector("h2").textContent = featured.name;
        lead.querySelector("p").textContent = `${featured.area} · válido ${formatTime(featured.validAt)}`;
        lead.querySelectorAll(".hero-meta b")[0].textContent = featured.wave == null ? "—" : `${featured.wave.toFixed(1)} m`;
        lead.querySelectorAll(".hero-meta b")[1].textContent = featured.period == null ? "—" : `${Math.round(featured.period)} s`;
        lead.querySelectorAll(".hero-meta b")[2].textContent = directionName(featured.direction);
      }
      document.getElementById("featuredWaveLabel").textContent = featured?.wave == null ? "A aguardar dados" : `Altura significativa · ${featured.wave.toFixed(1)} m`;
      document.getElementById("discoverSpots").innerHTML = spots.map(cardMarkup).join("");
      bindSpotCards(); renderSaved(); renderMapResults(currentFilter, document.getElementById("spotSearch").value); renderSpotDetail(selectedSpot);
      status.textContent = "Previsões dos modelos marinhos carregadas. Para fonte e hora da última consulta, abre Perfil → Terms & Conditions.";
      document.getElementById("forecastFetchedLabel").textContent = formatTime(forecastFetchedAt);
      if (atlasMap) renderMapResults(currentFilter, document.getElementById("spotSearch").value);
      setTimeout(loadMarineForecast, 30 * 60 * 1000);
    } catch (error) {
      status.textContent = "Não foi possível carregar a previsão neste momento. Tenta novamente mais tarde.";
      document.getElementById("forecastFetchedLabel").textContent = forecastFetchedAt ? `${formatTime(forecastFetchedAt)} (última consulta bem-sucedida)` : "Sem consulta bem-sucedida nesta sessão.";
      setTimeout(loadMarineForecast, 5 * 60 * 1000);
    }
  }

  let currentFilter = "all";
  document.querySelectorAll(".filter-chip").forEach(button => button.addEventListener("click", () => {
    document.querySelectorAll(".filter-chip").forEach(chip => chip.classList.toggle("active", chip === button));
    currentFilter = button.dataset.filter;
    renderMapResults(currentFilter, document.getElementById("spotSearch").value);
  }));
  document.getElementById("spotSearch").addEventListener("input", event => renderMapResults(currentFilter, event.target.value));
  document.querySelectorAll("[data-profile-tab]").forEach(button => button.addEventListener("click", () => {
    document.querySelectorAll("[data-profile-tab]").forEach(tab => { const active = tab === button; tab.classList.toggle("active", active); tab.setAttribute("aria-selected", String(active)); });
    document.querySelectorAll(".profile-pane").forEach(pane => pane.classList.toggle("active", pane.id === button.dataset.profileTab));
  }));
  document.getElementById("loginTrigger").addEventListener("click", () => {
    const menu = document.getElementById("loginMenu"); menu.hidden = !menu.hidden;
    document.getElementById("loginTrigger").setAttribute("aria-expanded", String(!menu.hidden));
  });
  document.addEventListener("click", event => {
    const wrap = document.querySelector(".login-wrap");
    if (!wrap.contains(event.target)) {
      document.getElementById("loginMenu").hidden = true;
      document.getElementById("loginTrigger").setAttribute("aria-expanded", "false");
    }
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      document.getElementById("loginMenu").hidden = true;
      document.getElementById("loginTrigger").setAttribute("aria-expanded", "false");
    }
  });
  document.getElementById("guestLogin").addEventListener("click", () => {
    localStorage.setItem("swell-atlas-demo-login", "visitor");
    document.getElementById("loginTrigger").innerHTML = "Visitante <span>⌄</span>";
    document.getElementById("loginMenu").hidden = true;
    showToast("Entraste como visitante. Sem conta ou localização partilhada.");
  });
  document.querySelectorAll(".menu-profile").forEach(button => button.addEventListener("click", () => { document.getElementById("loginMenu").hidden = true; }));
  const initialView = new URLSearchParams(location.search).get("view");
  if (["discover", "community"].includes(initialView)) go(initialView);
  document.querySelectorAll(".save-detail").forEach(button => button.addEventListener("click", () => toggleSaved(selectedSpot.name)));
  document.getElementById("presenceToggle").addEventListener("click", event => {
    event.currentTarget.textContent = "Session sharing is off · demo";
    showToast("Demo only — no location or session was shared");
  });
  document.getElementById("editProfile").addEventListener("click", () => showToast("Profile editing is a preview in this prototype"));
  document.querySelectorAll(".setting-row input").forEach(input => input.addEventListener("change", () => showToast("Preference updated on this screen only")));
  if (localStorage.getItem("swell-atlas-demo-login") === "visitor") document.getElementById("loginTrigger").innerHTML = "Visitante <span>⌄</span>";
  bindSpotCards();
  document.getElementById("discoverSpots").innerHTML = spots.map(cardMarkup).join("");
  bindSpotCards();
  saveState();
  loadMarineForecast();
})();
