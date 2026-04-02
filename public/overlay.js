const statusline = document.querySelector("#statusline");
const metrics = document.querySelector("#metrics");
const feed = document.querySelector("#feed");
const leaderboard = document.querySelector("#leaderboard");
const rarity = document.querySelector("#rarity");
const collector = document.querySelector("#collector");

async function loadOverlay() {
  try {
    const response = await fetch("/api/state", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const snapshot = await response.json();
    render(snapshot);
  } catch (error) {
    statusline.textContent = `OVERLAY DEGRADED // ${String(error)}`;
  }
}

function render(snapshot) {
  const now = new Date();
  statusline.textContent = `SYNC OK // ${now.toLocaleTimeString("ru-RU")} // PLAYERS ${snapshot.totalPlayers} // PULLS ${snapshot.totalPulls}`;

  metrics.innerHTML = [
    metric("TOTAL PULLS", snapshot.totalPulls),
    metric("FOUND RELICS", `${snapshot.foundArtifacts}/${snapshot.totalArtifacts}`),
    metric("ACTIVE PLAYERS", snapshot.totalPlayers),
    metric("LIVE PORT", window.location.port || "80"),
  ].join("");

  feed.innerHTML = snapshot.recentPulls.length
    ? snapshot.recentPulls.map(renderFeedItem).join("")
    : `<div class="feedItem muted">NO DROPS YET. TYPE !artifact IN CHAT TO START THE FEED.</div>`;

  leaderboard.innerHTML = snapshot.leaderboard.length
    ? snapshot.leaderboard.map(renderLeaderRow).join("")
    : `<div class="leaderRow muted">LEADERBOARD IS EMPTY.</div>`;

  rarity.innerHTML = snapshot.rarityTable.map(renderRarityRow).join("");

  collector.innerHTML = snapshot.topCollector
    ? `
      <div class="collectorName">@${escapeHtml(snapshot.topCollector.username)}</div>
      <div class="collectorMeta">UNIQUE ${snapshot.topCollector.uniqueCount}/${snapshot.totalArtifacts}</div>
      <div class="collectorMeta">SCORE ${snapshot.topCollector.score}</div>
      <div class="collectorMeta">STATUS // ARCHIVE LEADER</div>
    `
    : `
      <div class="collectorName">NO_SIGNAL</div>
      <div class="collectorMeta">Waiting for the first pull.</div>
    `;
}

function metric(label, value) {
  return `
    <div class="metric">
      <div class="metricLabel">${escapeHtml(String(label))}</div>
      <div class="metricValue">${escapeHtml(String(value))}</div>
    </div>
  `;
}

function renderFeedItem(item) {
  return `
    <div class="feedItem">
      <div class="muted">${formatTime(item.at)}</div>
      <div class="${item.duplicateLabel.trim() === "DUPL" ? "danger" : "badge"}">${escapeHtml(item.duplicateLabel)}</div>
      <div class="badge">${escapeHtml(item.rarity)}</div>
      <div><span class="muted">@${escapeHtml(item.username)}</span> -> ${escapeHtml(item.artifactName)}</div>
      <div>${escapeHtml(item.deltaLabel)}</div>
      <div class="muted">${escapeHtml(item.collectionLabel)}</div>
    </div>
  `;
}

function renderLeaderRow(item) {
  return `
    <div class="leaderRow">
      <div class="badge">#${item.rank}</div>
      <div>@${escapeHtml(item.username)}</div>
      <div>${item.score} SCORE</div>
      <div class="muted">${item.uniqueCount} UNI / ${item.fragments} FRG</div>
    </div>
  `;
}

function renderRarityRow(item) {
  return `
    <div class="rarityRow">
      <div class="badge">${escapeHtml(item.rarity.toUpperCase())}</div>
      <div>${escapeHtml(item.bar)}</div>
      <div>${item.count}</div>
      <div class="muted">${item.percent.toFixed(1)}%</div>
    </div>
  `;
}

function formatTime(isoString) {
  const date = new Date(isoString);
  return date.toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

loadOverlay();
setInterval(loadOverlay, 2500);

