(function(){
  "use strict";

  /* ===================== State ===================== */
  const state = {
    unit: "celsius",      // celsius | fahrenheit
    lat: 17.385, lon: 78.4867,
    place: "Hyderabad", region: "Telangana, India",
    lastData: null,
  };

  /* ===================== DOM refs ===================== */
  const el = (id) => document.getElementById(id);
  const searchInput = el("searchInput");
  const suggestList = el("suggestList");
  const loadingState = el("loadingState");
  const errorState = el("errorState");
  const content = el("content");
  const skyLayer = el("sky");

  /* ===================== Weather code → meaning ===================== */
  const WMO = {
    0:  { text: "Clear sky",        theme: "clear"   },
    1:  { text: "Mostly clear",     theme: "clear"   },
    2:  { text: "Partly cloudy",    theme: "cloudy"  },
    3:  { text: "Overcast",         theme: "cloudy"  },
    45: { text: "Fog",              theme: "fog"     },
    48: { text: "Rime fog",         theme: "fog"     },
    51: { text: "Light drizzle",    theme: "rain"    },
    53: { text: "Drizzle",          theme: "rain"    },
    55: { text: "Dense drizzle",    theme: "rain"    },
    56: { text: "Freezing drizzle", theme: "rain"    },
    57: { text: "Freezing drizzle", theme: "rain"    },
    61: { text: "Light rain",       theme: "rain"    },
    63: { text: "Rain",             theme: "rain"    },
    65: { text: "Heavy rain",       theme: "rain"    },
    66: { text: "Freezing rain",    theme: "rain"    },
    67: { text: "Freezing rain",    theme: "rain"    },
    71: { text: "Light snow",       theme: "snow"    },
    73: { text: "Snow",             theme: "snow"    },
    75: { text: "Heavy snow",       theme: "snow"    },
    77: { text: "Snow grains",      theme: "snow"    },
    80: { text: "Rain showers",     theme: "rain"    },
    81: { text: "Rain showers",     theme: "rain"    },
    82: { text: "Violent showers",  theme: "rain"    },
    85: { text: "Snow showers",     theme: "snow"    },
    86: { text: "Heavy snow showers",theme:"snow"    },
    95: { text: "Thunderstorm",     theme: "storm"   },
    96: { text: "Thunderstorm, hail",theme:"storm"   },
    99: { text: "Thunderstorm, hail",theme:"storm"   },
  };
  function wmo(code){ return WMO[code] || { text: "Unknown", theme: "cloudy" }; }

  const THEMES = {
    clear_day:   { sky1:"#4FACFE", sky2:"#85D3F2", sky3:"#FFE9A8" },
    clear_night: { sky1:"#0F2027", sky2:"#203A5C", sky3:"#3A5A78" },
    cloudy_day:  { sky1:"#7C8AA0", sky2:"#A8B4C4", sky3:"#D7DDE8" },
    cloudy_night:{ sky1:"#232B3E", sky2:"#3B4256", sky3:"#565F78" },
    fog_day:     { sky1:"#8E9BA8", sky2:"#B7C2CC", sky3:"#E4E9ED" },
    fog_night:   { sky1:"#232A33", sky2:"#3A4450", sky3:"#54606C" },
    rain_day:    { sky1:"#3A5470", sky2:"#5C7A93", sky3:"#8FA7B8" },
    rain_night:  { sky1:"#141C28", sky2:"#22303F", sky3:"#334455" },
    snow_day:    { sky1:"#7C9BC2", sky2:"#AFCBE0", sky3:"#EAF6FB" },
    snow_night:  { sky1:"#1B2740", sky2:"#2E3E5C", sky3:"#4A5C7D" },
    storm_day:   { sky1:"#232041", sky2:"#3A356B", sky3:"#524B85" },
    storm_night: { sky1:"#0B0A1A", sky2:"#1C1935", sky3:"#2C2750" },
  };

  /* ===================== Icons ===================== */
  function iconSVG(theme, isDay, size){
    size = size || 48;
    const s = `width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"`;
    if(theme === "clear" && isDay){
      return `<svg ${s}><circle cx="32" cy="32" r="14" fill="#FFD166"/><g stroke="#FFD166" stroke-width="3" stroke-linecap="round">
        <line x1="32" y1="4" x2="32" y2="12"/><line x1="32" y1="52" x2="32" y2="60"/>
        <line x1="4" y1="32" x2="12" y2="32"/><line x1="52" y1="32" x2="60" y2="32"/>
        <line x1="12" y1="12" x2="17.5" y2="17.5"/><line x1="46.5" y1="46.5" x2="52" y2="52"/>
        <line x1="52" y1="12" x2="46.5" y2="17.5"/><line x1="17.5" y1="46.5" x2="12" y2="52"/>
      </g></svg>`;
    }
    if(theme === "clear" && !isDay){
      return `<svg ${s}><path d="M42 12a20 20 0 1 0 10 26 16 16 0 0 1-10-26Z" fill="#F4F1EA"/></svg>`;
    }
    if(theme === "cloudy" && isDay){
      return `<svg ${s}><circle cx="24" cy="26" r="9" fill="#FFD166" opacity="0.9"/><ellipse cx="34" cy="38" rx="18" ry="12" fill="#F4F6F8"/><ellipse cx="22" cy="40" rx="12" ry="9" fill="#E3E8EC"/></svg>`;
    }
    if(theme === "cloudy" && !isDay){
      return `<svg ${s}><ellipse cx="34" cy="36" rx="18" ry="12" fill="#D8DEE6"/><ellipse cx="22" cy="38" rx="12" ry="9" fill="#C3CBD6"/></svg>`;
    }
    if(theme === "fog"){
      return `<svg ${s}><g stroke="#DCE3E8" stroke-width="4" stroke-linecap="round"><line x1="10" y1="24" x2="54" y2="24"/><line x1="16" y1="32" x2="58" y2="32"/><line x1="8" y1="40" x2="50" y2="40"/><line x1="18" y1="48" x2="56" y2="48"/></g></svg>`;
    }
    if(theme === "rain"){
      return `<svg ${s}><ellipse cx="32" cy="26" rx="18" ry="12" fill="#AEB9C4"/><g stroke="#8FD3FE" stroke-width="3" stroke-linecap="round">
        <line x1="22" y1="42" x2="18" y2="54"/><line x1="32" y1="42" x2="28" y2="54"/><line x1="42" y1="42" x2="38" y2="54"/>
      </g></svg>`;
    }
    if(theme === "snow"){
      return `<svg ${s}><ellipse cx="32" cy="24" rx="18" ry="11" fill="#C9D6E3"/><g fill="#FFFFFF"><circle cx="22" cy="46" r="3"/><circle cx="32" cy="50" r="3"/><circle cx="42" cy="46" r="3"/></g></svg>`;
    }
    if(theme === "storm"){
      return `<svg ${s}><ellipse cx="32" cy="24" rx="18" ry="11" fill="#8C8FA6"/><path d="M30 38l-8 14h9l-4 10 14-16h-9l6-8z" fill="#FFD166"/></svg>`;
    }
    return `<svg ${s}><circle cx="32" cy="32" r="18" fill="#ccc"/></svg>`;
  }

  /* ===================== Ambient sky (static, no motion) ===================== */
  function renderSky(theme, isDay){
    let html = "";
    html += isDay ? `<div class="sun"></div>` : `<div class="moon"></div>`;

    if(theme === "clear"){
      if(isDay){ html += `<div class="cloud c2"></div>`; }
    } else if(theme === "cloudy" || theme === "fog" || theme === "rain" || theme === "snow" || theme === "storm"){
      html += `<div class="cloud c1"></div><div class="cloud c2"></div><div class="cloud c3"></div>`;
    }
    skyLayer.innerHTML = html;
  }

  function applyTheme(theme, isDay){
    const key = theme + "_" + (isDay ? "day" : "night");
    const t = THEMES[key] || THEMES.clear_day;
    document.documentElement.style.setProperty("--sky-1", t.sky1);
    document.documentElement.style.setProperty("--sky-2", t.sky2);
    document.documentElement.style.setProperty("--sky-3", t.sky3);
    renderSky(theme, isDay);
  }

  /* ===================== Helpers ===================== */
  function timeParts(iso){
    // iso like "2026-07-05T14:00" — parse without timezone shifting
    const m = iso.match(/T(\d{2}):(\d{2})/);
    if(!m) return { h:0, m:0 };
    return { h: parseInt(m[1],10), m: parseInt(m[2],10) };
  }
  function fmt12(iso){
    const { h, m } = timeParts(iso);
    const ampm = h >= 12 ? "PM" : "AM";
    let hh = h % 12; if(hh === 0) hh = 12;
    return `${hh}${m ? ":"+String(m).padStart(2,"0") : ""} ${ampm}`;
  }
  function round(n){ return Math.round(n); }
  function unitSymbol(){ return state.unit === "celsius" ? "°C" : "°F"; }

  /* ===================== Rendering ===================== */
  function renderAll(data){
    state.lastData = data;
    const cur = data.current;
    const daily = data.daily;

    const isDay = cur.is_day === 1;
    const info = wmo(cur.weather_code);
    applyTheme(info.theme, isDay);

    el("placeName").textContent = state.place;
    el("tempNow").textContent = round(cur.temperature_2m);
    el("tempUnitLabel").textContent = unitSymbol();
    el("conditionText").textContent = info.text;
    el("feelsLike").textContent = `Feels like ${round(cur.apparent_temperature)}${unitSymbol()}`;
    el("tempHigh").textContent = `${round(daily.temperature_2m_max[0])}°`;
    el("tempLow").textContent = `${round(daily.temperature_2m_min[0])}°`;
    el("heroIcon").innerHTML = iconSVG(info.theme, isDay, 170);
    el("lastUpdated").textContent = `Updated ${fmt12(cur.time)} · ${state.region}`;

    showContent();
  }

  /* ===================== States ===================== */
  function showLoading(){
    loadingState.classList.remove("hidden");
    errorState.classList.add("hidden");
    content.classList.add("hidden");
  }
  function showError(){
    loadingState.classList.add("hidden");
    errorState.classList.remove("hidden");
    content.classList.add("hidden");
  }
  function showContent(){
    loadingState.classList.add("hidden");
    errorState.classList.add("hidden");
    content.classList.remove("hidden");
  }

  /* ===================== API ===================== */
  async function fetchWeather(){
    showLoading();
    try{
      const url = new URL("https://api.open-meteo.com/v1/forecast");
      url.searchParams.set("latitude", state.lat);
      url.searchParams.set("longitude", state.lon);
      url.searchParams.set("current", "temperature_2m,apparent_temperature,is_day,weather_code");
      url.searchParams.set("daily", "temperature_2m_max,temperature_2m_min");
      url.searchParams.set("temperature_unit", state.unit);
      url.searchParams.set("timezone", "auto");
      url.searchParams.set("forecast_days", "1");

      const res = await fetch(url.toString());
      if(!res.ok) throw new Error("weather fetch failed");
      const data = await res.json();
      renderAll(data);
    }catch(err){
      console.error(err);
      showError();
    }
  }

  async function geocode(query){
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.searchParams.set("name", query);
    url.searchParams.set("count", "6");
    url.searchParams.set("language", "en");
    const res = await fetch(url.toString());
    if(!res.ok) throw new Error("geocode failed");
    const data = await res.json();
    return data.results || [];
  }

  async function reverseGeocode(lat, lon){
    try{
      const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`;
      const res = await fetch(url);
      if(!res.ok) throw new Error();
      const data = await res.json();
      return {
        name: data.city || data.locality || "Current location",
        region: [data.principalSubdivision, data.countryName].filter(Boolean).join(", ")
      };
    }catch(e){
      return { name: "Current location", region: "" };
    }
  }

  /* ===================== Search UI ===================== */
  let debounceTimer = null;
  searchInput.addEventListener("input", () => {
    const q = searchInput.value.trim();
    clearTimeout(debounceTimer);
    if(q.length < 2){
      suggestList.classList.add("hidden");
      suggestList.innerHTML = "";
      return;
    }
    debounceTimer = setTimeout(async () => {
      try{
        const results = await geocode(q);
        renderSuggestions(results);
      }catch(e){
        suggestList.classList.add("hidden");
      }
    }, 320);
  });

  function renderSuggestions(results){
    if(!results.length){
      suggestList.classList.add("hidden");
      suggestList.innerHTML = "";
      return;
    }
    suggestList.innerHTML = results.map((r, i) => {
      const region = [r.admin1, r.country].filter(Boolean).join(", ");
      return `<li role="option" tabindex="0" data-idx="${i}"><span>${r.name}</span><span class="region">${region}</span></li>`;
    }).join("");
    suggestList.classList.remove("hidden");

    Array.from(suggestList.children).forEach((li, i) => {
      const r = results[i];
      const pick = () => {
        state.lat = r.latitude; state.lon = r.longitude;
        state.place = r.name;
        state.region = [r.admin1, r.country].filter(Boolean).join(", ");
        suggestList.classList.add("hidden");
        searchInput.value = "";
        fetchWeather();
      };
      li.addEventListener("click", pick);
      li.addEventListener("keydown", (e) => { if(e.key === "Enter") pick(); });
    });
  }

  document.addEventListener("click", (e) => {
    if(!e.target.closest(".search-area")) suggestList.classList.add("hidden");
  });

  /* ===================== Unit toggle ===================== */
  el("unitC").addEventListener("click", () => setUnit("celsius"));
  el("unitF").addEventListener("click", () => setUnit("fahrenheit"));
  function setUnit(u){
    if(state.unit === u) return;
    state.unit = u;
    el("unitC").classList.toggle("active", u === "celsius");
    el("unitF").classList.toggle("active", u === "fahrenheit");
    el("unitC").setAttribute("aria-pressed", u === "celsius");
    el("unitF").setAttribute("aria-pressed", u === "fahrenheit");
    fetchWeather();
  }

  /* ===================== Geolocation ===================== */
  el("locBtn").addEventListener("click", () => {
    if(!navigator.geolocation){
      alert("Geolocation isn't available in this browser.");
      return;
    }
    showLoading();
    navigator.geolocation.getCurrentPosition(async (pos) => {
      state.lat = pos.coords.latitude;
      state.lon = pos.coords.longitude;
      const place = await reverseGeocode(state.lat, state.lon);
      state.place = place.name;
      state.region = place.region;
      fetchWeather();
    }, () => {
      showError();
    }, { timeout: 8000 });
  });

  el("retryBtn").addEventListener("click", fetchWeather);

  /* ===================== Init ===================== */
  fetchWeather();
})();