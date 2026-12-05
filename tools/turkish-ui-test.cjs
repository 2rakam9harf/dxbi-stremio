// Build the desktop app, then run this file with its Electron binary.
// Pass --test-english for the same isolated smoke test with English UI copy.
const { app, session } = require("electron");
const assert = require("node:assert/strict");
const { mkdirSync, mkdtempSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");

const english = process.argv.includes("--test-english");
const language = english ? "en-US" : "tr-TR";
const profile = mkdtempSync(join(tmpdir(), "dxbi-ui-language-"));
mkdirSync(join(profile, "plugins"));
writeFileSync(join(profile, "plugins", "dxbi-data.plugin.json"), "{}");
const appPath = join(__dirname, "..", "app");
app.setPath("userData", profile);
app.setAppPath(appPath);
app.setAsDefaultProtocolClient = () => false;
process.env.DXBI_DATA_DIR = profile;
process.env.DXBI_IMPORT = "fresh";
process.env.DXBI_MPV = "0";
process.argv.push("--no-stremio-server");

// Keep network responses and Stremio state synthetic. The desktop preload and the
// installed-from-build dx.bi plugin are the real implementations.
const fixture = `<!doctype html><html lang="${language}"><head><title>Stremio</title></head>
<body><main id="app"></main><script>
  const seed = { _id: "tt1234567", type: "movie", name: "A Story & Its Sequel", state: { lastWatched: new Date().toISOString() } };
  localStorage.setItem("library_recent", JSON.stringify({ items: { [seed._id]: seed } }));
  localStorage.setItem("dxbi.forYou", JSON.stringify({
    sig: "main|" + seed._id, t: Date.now(), name: seed.name,
    list: [{ _id: "tt1234568", type: "movie", name: "Another Story", poster: "" }],
  }));
  window.core = {
    async getState(model) {
      if (model === "ctx") return { profile: { settings: { interfaceLanguage: "${language}" }, addons: [] } };
      if (model === "player") return {};
      return {};
    },
    async dispatch() {},
  };
  const app = document.getElementById("app");
  function render() {
    if (location.hash.startsWith("#/settings")) {
      if (app.querySelector(".settings-content-fixture")) return;
      app.innerHTML = '<div class="settings-content-fixture"><nav class="menu-fixture"><div class="group-fixture"><div class="label-fixture">Stremio</div><a class="item-fixture selected-fixture"><div class="item-label-fixture">Interface</div></a></div></nav><div class="pane-fixture"><section class="page-fixture"><div class="head-fixture"><h1>Interface</h1><p></p></div><section class="group-fixture"><div class="heading-fixture"><h2>General</h2></div><div class="card-fixture"><div class="row-fixture"><div class="heading-fixture"><div class="text-fixture"><div class="label-fixture">Language</div></div></div><div class="control-fixture"></div></div></div></section></section></div></div>';
    } else if (location.hash.startsWith("#/player")) {
      app.innerHTML = '<div class="player-container-fixture"><video></video><div class="control-bar-buttons-container-fixture"></div></div>';
    } else if (location.hash.startsWith("#/detail")) {
      app.innerHTML = '<div class="metadetails-container-fixture"><div class="meta-preview-container-fixture"><div class="action-buttons-container-fixture"></div></div></div>';
    } else {
      app.innerHTML = '<div class="board-content-fixture"><div class="board-row-poster-fixture meta-row-container-fixture"><div class="header-container-fixture"><div class="title-container-fixture"><div class="title-fixture">Example</div></div></div><div class="meta-items-container-fixture"><div class="meta-item-container-fixture"><a class="meta-item-link-fixture" href="#/detail/movie/tt1234567/tt1234567"><div class="poster-container-fixture"></div></a></div></div></div></div><div class="nav-menu-container-fixture"><div class="nav-menu-option-container-fixture"><div class="nav-menu-option-label-fixture">Stremio</div></div></div>';
    }
  }
  render();
  addEventListener("hashchange", render);
</script></body></html>`;

app.once("ready", () => {
    session.defaultSession.protocol.handle("https", (request) => new URL(request.url).origin === "https://web.stremio.com"
        ? new Response(fixture, { headers: { "content-type": "text/html; charset=utf-8" } })
        : new Response(null, { status: 404 }));
    session.defaultSession.protocol.handle("http", () => new Response(null, { status: 404 }));
});

async function verify(win) {
    const result = await win.webContents.executeJavaScript(`(async () => {
      const get = (selector) => document.querySelector(selector);
      const wait = async (label, find) => {
        for (let i = 0; i < 100; i++) {
          const value = await find();
          if (value) return value;
          await new Promise(r => setTimeout(r, 50));
        }
        throw new Error(label);
      };
      const select = ${english} ? (en, tr) => en : (en, tr) => tr;
      const api = window.StremioEnhancedAPI;
      const schema = await wait("registered schema", () => api?.getRegisteredSettings("dxbi"));
      const valid = schema.filter(s => s.type === "select").every(s =>
        s.options.map(o => o.value).join() === s.turkish.options.map(o => o.value).join()
      );
      if (!valid || schema.some(s => !s.turkish?.label || s.label === s.turkish.label ||
          (s.description && (!s.turkish.description || s.description === s.turkish.description)) ||
          !s.turkish.group || s.group === s.turkish.group)) throw new Error("schema coverage or values");
      location.hash = "#/settings/dxbi-customise";
      const search = await wait("customise controls", () => get(".dxn-search input"));
      search.value = select("picture", "görüntü");
      search.dispatchEvent(new Event("input"));
      const customise = get('[data-page="customise"]');
      if (!customise.textContent.includes(select("Picture & sound panel", "Görüntü ve ses paneli")) ||
          !customise.querySelector(".dxn-row:not(.is-hidden)") ||
          search.placeholder !== select("Search dx.bi settings", "dx.bi ayarlarında ara")) throw new Error("customise labels or search");
      location.hash = "#/settings/dxbi-about";
      const about = await wait("App settings", () => {
        const page = get('[data-page="about"].is-on');
        return page?.querySelector("[data-dxbi-section=window]") && page;
      });
      if (!about.textContent.includes(select("External Player", "Harici oynatıcı"))) throw new Error("App settings labels");
      location.hash = "#/player";
      (await wait("Picture & sound button", () => get(".dx-tune-btn"))).click();
      const panel = await wait("Picture & sound controls", () => get(".dxt-panel .dxt-opt") && get(".dxt-panel"));
      if (panel.getAttribute("aria-label") !== select("Picture & sound", "Görüntü ve ses") ||
          !panel.textContent.includes(select("Night mode", "Gece modu")) ||
          !panel.querySelector('[data-audio="night"]')) throw new Error("Picture & sound labels or controls");
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "?", bubbles: true }));
      const shortcuts = await wait("shortcut dialog", () => get(".is-keys"));
      if (!shortcuts.textContent.includes(select("Subtitle delay", "Altyazı gecikmesi"))) throw new Error("shortcut labels");
      shortcuts.querySelector("[data-act=close]").click();
      (await wait("statistics button", () => get(".dx-stats-btn"))).click();
      const statistics = await wait("statistics panel", () => get(".dxt-panel.is-stats .dxs-head") && get(".dxt-panel.is-stats"));
      if (!statistics.textContent.includes(select("Stream stats", "Kaynak istatistikleri")) ||
          !statistics.textContent.includes(select("Network", "Ağ"))) throw new Error("statistics labels");
      statistics.querySelector("[data-act=close]").click();
      (await wait("watch party button", () => get(".dxp-player-btn"))).click();
      const party = await wait("watch party lobby", () => get(".dxp-panel [data-act=create]") && get(".dxp-panel"));
      if (!party.textContent.includes(select("Start a party", "Birlikte izleme başlat"))) throw new Error("watch party labels");
      party.querySelector("[data-act=close]").click();
      get(".player-container-fixture").insertAdjacentHTML("beforeend", '<div class="error-layer-fixture"><div class="error-label-fixture">Network error</div></div>');
      await wait("playback help", () => select(
        /Stremio's streaming server isn't running|This stream didn't load/,
        /Stremio yayın sunucusu çalışmıyor|Bu kaynak yüklenemedi/,
      ).test(get(".dxe-playhelp")?.textContent || ""));
      location.hash = "#/board";
      const menu = (label) => [...document.querySelectorAll(".dxe-menu-item")].find(el => el.textContent.trim() === label);
      (await wait("report menu item", () => menu(select("Report a problem", "Sorun bildir")))).click();
      const report = await wait("report dialog", () => get(".dxe-report-card"));
      if (!report.textContent.includes(select("Send report", "Raporu gönder"))) throw new Error("report labels");
      report.querySelector("[data-cancel]").click();
      (await wait("downloads menu item", () => menu(select("Downloads", "İndirilenler")))).click();
      const downloads = await wait("downloads dialog", () => get(".dxd-page"));
      if (!downloads.textContent.includes(select("No downloads yet", "Henüz indirme yok"))) throw new Error("download labels");
      downloads.querySelector("[data-act=close]").click();
      const recommendation = await wait("recommendation heading", () => get(".dxe-foryou .title-fixture[title]"));
      const heading = select("Because you watched A Story & Its Sequel", "A Story & Its Sequel izlediğiniz için");
      if (recommendation.textContent !== heading || recommendation.title !== heading) throw new Error("recommendation label or tooltip");
      location.hash = "#/detail/movie/tt1234567/tt1234567";
      const download = await wait("movie download button", () => get(".dxd-movie"));
      if (download.textContent.trim() !== select("Download", "İndir")) throw new Error("movie download label");
      return schema.length;
    })()`);
    assert(result > 40);
    console.log(`PASS ${language}: ${result} settings, search, App page, picture/sound, stream stats, shortcuts, party, playback help, report, downloads, recommendation heading and movie download button`);
}

let verifying = false;
const timer = setTimeout(() => { console.error("Timed out waiting for the isolated app"); app.exit(1); }, 25000);
app.on("browser-window-created", (_, win) => {
    win.webContents.on("did-finish-load", async () => {
        if (verifying || !win.webContents.getURL().startsWith("https://web.stremio.com/")) return;
        verifying = true;
        try {
            await verify(win);
            clearTimeout(timer);
            app.exit(0);
        } catch (error) {
            console.error(error.message);
            app.exit(1);
        }
    });
});
require(join(appPath, "dist", "main.js"));
