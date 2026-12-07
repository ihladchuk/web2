// Варіант 4: Персонажі (Rick and Morty API)
// Точна адреса запиту: https://rickandmortyapi.com/api/character/?name={q}

const STORAGE_KEY = "rm_favorites_v4";
const API_BASE = "https://rickandmortyapi.com/api/character/?name=";

const formEl = document.getElementById("search-form");
const inputEl = document.getElementById("q");
const submitBtn = document.getElementById("submit-btn");
const statusEl = document.getElementById("status");
const retryWrapEl = document.getElementById("retry-wrap");
const retryBtn = document.getElementById("retry-btn");
const resultsEl = document.getElementById("results");
const savedEl = document.getElementById("saved");
const savedCountEl = document.getElementById("saved-count");

let lastQuery = "";
let currentResults = [];
let favorites = loadFavorites();

function loadFavorites() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveFavorites() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
}

function setStatus(message, isError = false, showRetry = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("error", isError);
  retryWrapEl.classList.toggle("hidden", !showRetry);
}

async function fetchCharacters(query) {
  const url = `${API_BASE}${encodeURIComponent(query)}`;
  const response = await fetch(url);

  if (response.status === 404) {
    return [];
  }

  if (response.status >= 500) {
    throw new Error(`Server error: ${response.status}`);
  }

  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  const data = await response.json();
  return Array.isArray(data.results) ? data.results : [];
}

function normalizeCharacter(item) {
  return {
    id: item.id,
    name: item.name ?? "Невідомо",
    status: item.status ?? "Невідомо",
    species: item.species ?? "Невідомо",
    originName: item.origin?.name ?? "Невідомо",
    image: item.image ?? ""
  };
}

function isFavorite(id) {
  return favorites.some((fav) => fav.id === id);
}

function addToFavorites(character) {
  if (isFavorite(character.id)) return;
  favorites.push(character);
  saveFavorites();
  renderFavorites();
  renderResults(currentResults);
}

function removeFromFavorites(id) {
  favorites = favorites.filter((fav) => fav.id !== id);
  saveFavorites();
  renderFavorites();
  renderResults(currentResults);
}

function createMetaRow(label, value) {
  const li = document.createElement("li");
  const strong = document.createElement("strong");
  strong.textContent = `${label}: `;
  const span = document.createElement("span");
  span.textContent = value;
  li.append(strong, span);
  return li;
}

function renderResults(items) {
  resultsEl.replaceChildren();

  items.forEach((char) => {
    const card = document.createElement("article");
    card.className = "card";

    if (char.image) {
      const img = document.createElement("img");
      img.className = "card-img";
      img.src = char.image;
      img.alt = char.name;
      img.loading = "lazy";
      card.appendChild(img);
    }

    const body = document.createElement("div");
    body.className = "card-body";

    const title = document.createElement("h3");
    title.className = "card-title";
    title.textContent = char.name;

    const meta = document.createElement("ul");
    meta.className = "meta-list";
    meta.append(
      createMetaRow("Status", char.status),
      createMetaRow("Species", char.species),
      createMetaRow("Origin", char.originName)
    );

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const favBtn = document.createElement("button");
    favBtn.type = "button";
    const alreadySaved = isFavorite(char.id);
    favBtn.textContent = alreadySaved ? "В улюбленому" : "В улюблене";
    favBtn.disabled = alreadySaved;
    favBtn.addEventListener("click", () => addToFavorites(char));

    actions.appendChild(favBtn);
    body.append(title, meta, actions);
    card.appendChild(body);
    resultsEl.appendChild(card);
  });
}

function renderFavorites() {
  savedEl.replaceChildren();
  savedCountEl.textContent = String(favorites.length);

  if (favorites.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-note";
    empty.textContent = "Список улюбленого поки порожній.";
    savedEl.appendChild(empty);
    return;
  }

  favorites.forEach((char) => {
    const item = document.createElement("div");
    item.className = "saved-item";

    if (char.image) {
      const img = document.createElement("img");
      img.className = "saved-thumb";
      img.src = char.image;
      img.alt = char.name;
      item.appendChild(img);
    }

    const info = document.createElement("div");
    const nameEl = document.createElement("p");
    nameEl.className = "saved-title";
    nameEl.textContent = char.name;

    const subEl = document.createElement("p");
    subEl.className = "saved-sub";
    subEl.textContent = `${char.species} · ${char.originName}`;

    info.append(nameEl, subEl);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "danger-btn";
    removeBtn.textContent = "Прибрати";
    removeBtn.addEventListener("click", () => removeFromFavorites(char.id));

    item.append(info, removeBtn);
    savedEl.appendChild(item);
  });
}

async function performSearch(query) {
  const trimmed = query.trim();
  if (!trimmed) return;

  lastQuery = trimmed;
  submitBtn.disabled = true;
  resultsEl.replaceChildren();
  currentResults = [];
  setStatus("Шукаю...", false, false);

  try {
    const rawList = await fetchCharacters(trimmed);
    const normalized = rawList.map(normalizeCharacter);

    if (normalized.length === 0) {
      setStatus("Нічого не знайдено", false, false);
      return;
    }

    currentResults = normalized;
    setStatus(`Знайдено персонажів: ${normalized.length}`, false, false);
    renderResults(currentResults);
  } catch {
    setStatus("Не вдалося завантажити", true, true);
  } finally {
    submitBtn.disabled = false;
  }
}

formEl.addEventListener("submit", (event) => {
  event.preventDefault();
  performSearch(inputEl.value);
});

retryBtn.addEventListener("click", () => {
  if (lastQuery) {
    performSearch(lastQuery);
  }
});

renderFavorites();