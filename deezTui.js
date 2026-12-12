/**
 * SpoTUI for Deezer (DeezMod plugin) — DezTUI / BY BUZCUK
 * ---------------------------------------------------------------------------
 * Deezer'in sadece GORUNUMUNU degistirir: sarki yerleri/bloklari ayni kalir,
 * renkler, yazi tipi, butonlar, player bar ve sarki sozleri SpoTUI (terminal)
 * tarzina cevrilir. Premium/free muzik indirme ile ilgili hicbir sey yapmaz.
 *
 * Komutlar (ust bardaki yaziya tikla ya da konsolda window.tui(...) cagir):
 *   help | play | pause | search | lyrics | theme | visualizer | playlist | queue
 *   tui -wp <url> [-o <opacity>]     -> wallpaper degistir
 *   tui -wp off                      -> wallpaper kapat
 *   tui -t pull <theme_id>           -> tema degistir
 *
 * Temalar: orange-terminal | green-terminal | red-dark-anime | deep-dark-purple
 * Progress stilleri: classic-block | gradient | thin | chevron | triangle
 *
 * Kaldirma: Bu dosyayi silmek yeterlidir (sonra Deezer'i kapatip tekrar ac).
 * Ayarlar (tema/wallpaper/hover rengi/aktif satir rengi/progress stili)
 * localStorage'da "spotui-deezer-settings-v1" anahtarinda saklanir.
 */
(function () {
  "use strict";

  // KRITIK KORUMA: DeezMod plugin'i bazen ana surec/Js ortaminda da degerlendirir.
  // window/document yoksa HICBIR SEY YAPMADAN sessizce cik. Aksi halde
  // referans hatasi Deezer'in "App is ready" adiminda takilmasina,
  // pencerenin hic acilmamasina yol acabiliyor (main.log'da dogrulandi).
  try {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  // DeezMod ayni plugin'i iki kez yuklerse ikinci kopyayi calistirma.
  if (window.__spotuiDeezerLoaded) return;

  // Ikileme korumasi: Asil muzik arayuzu Electron'un yerel (file:) dokumaninda;
  // https://www.deezer.com sadece giris (login) webview'i. Plugin ikisine de
  // enjekte edilirse ust bar iki kez gorunur. Sadece yerel arayuzde calis,
  // deezer.com webview'unda sessizce cik.
  if (window.location && window.location.protocol === "https:") return;
  window.__spotuiDeezerLoaded = true;

  var STYLE_ID = "spotui-deezer-style";
  var SETTINGS_KEY = "spotui-deezer-settings-v1";
  var USERNAME = "buz"; // Ust bar: buz@deezer:~$  (varsayilan: user@deezer:~$)
  var BAR_PLACEHOLDER = "user@deezer:~$ help | play | pause | search | lyrics | theme | visualizer | fullscreen | wallpaper";
  var BAR_COMMANDS = ["help", "play", "pause", "search", "lyrics", "theme", "visualizer", "fullscreen", "wallpaper"];

  // Dil: Deezer'in dilini algila (dz_lang cookie / html lang / tarayici dili).
  // Ingilizce arayuzde panel yazilari da Ingilizce olur.
  function detectLang() {
    try {
      var m = document.cookie.match(/(?:^|;\s*)dz_lang=([^;]+)/);
      if (m) return decodeURIComponent(m[1]).replace(/"/g, "").toLowerCase().indexOf("tr") === 0 ? "tr" : "en";
    } catch (e) { /* yut */ }
    var docLang = (document.documentElement.lang || "").toLowerCase();
    if (docLang.indexOf("tr") === 0) return "tr";
    if (docLang) return "en";
    var nav = (navigator.language || "").toLowerCase();
    return nav.indexOf("tr") === 0 ? "tr" : "en";
  }
  var LANG = detectLang();

  var EN_MAP = [
    ["Komutlar:", "Commands:"],
    ["Komut listesi acildi.", "Command list opened."],
    ["Tema uygulandi: ", "Theme applied: "],
    ["Tema bulunamadi: ", "Theme not found: "],
    ["Tema secimi acildi.", "Theme picker opened."],
    ["Temalar listelendi.", "Themes listed."],
    ["Temalar (tui -t pull &lt;id&gt;):", "Themes (tui -t pull &lt;id&gt;):"],
    ["Ornek wallpaperlar:", "Example wallpapers:"],
    ["Kendi dosyandan sec...", "Pick from your own file..."],
    ["Wallpaper ayarlandi: ", "Wallpaper set: "],
    ["Wallpaper ayarlandi", "Wallpaper set"],
    ["Wallpaper kapatildi.", "Wallpaper turned off."],
    ["Wallpaper komutu: ", "Wallpaper command: "],
    ["Dosya secici acildi.", "File picker opened."],
    ["Dosya secici hazir degil, birazdan tekrar dene.", "File picker not ready yet, try again in a moment."],
    ["Oynatiliyor.", "Playing."],
    ["Oynat dugmesine basildi.", "Play button pressed."],
    ["Oynat dugmesi bulunamadi.", "Play button not found."],
    ["Duraklatildi.", "Paused."],
    ["Duraklat dugmesine basildi.", "Pause button pressed."],
    ["Pause dugmesi bulunamadi.", "Pause button not found."],
    ["Arama kutusu odaklandi.", "Search box focused."],
    ["Arama kutusu aciliyor olabilir.", "Search box may be opening."],
    ["Arama kutusu bu sayfada bulunamadi.", "Search box not found on this page."],
    ["Arama kutusuna ", "Search box: "],
    ["\" yazildi. Enter ile ara.", "\" typed. Press Enter to search."],
    ["Sarki sozleri acildi (native).", "Lyrics opened (native)."],
    ["Sozler dugmesi bulunamadi. Player'daki soz simgesini kullan.", "Lyrics button not found. Use the lyrics icon in the player."],
    ["Visualizer acildi.", "Visualizer on."],
    ["Visualizer kapandi.", "Visualizer off."],
    ["Tam ekran kapatildi.", "Fullscreen off."],
    ["Tam ekran acilamadi.", "Could not enter fullscreen."],
    ["Tam ekran bu ortamda acilamadi.", "Fullscreen is not available here."],
    ["Tam ekran acildi.", "Fullscreen on."],
    ["Bilinmeyen komut: ", "Unknown command: "],
    [". help yaz.", ". Type help."],
    ["Kuyruk", "Queue"],
    [" sarki listelendi.", " tracks listed."],
    ["Liste bulunamadi.", "List not found."],
    ["Bu sayfada sarki listesi bulunamadi. Playlist sayfasini acip tekrar dene.", "No track list found on this page. Open a playlist and try again."],
    ["Tema ornekleri: orange-terminal, green-terminal, red-dark-anime, deep-dark-purple<br>", "Theme examples: orange-terminal, green-terminal, red-dark-anime, deep-dark-purple<br>"],
    ["Progress stilleri: ", "Progress styles: "],
    ["(opaklik: ", "(opacity: "],
    ["Lutfen bir resim dosyasi sec (jpg/png/webp).", "Please pick an image file (jpg/png/webp)."],
    ["Dosya okunamadi.", "Could not read the file."],
    ["Bu buyuklukte kalici kaydedilemeyebilir; bu oturumda gecerlidir.", "This size may not persist; valid for this session only."],
    [" KB, kalici)", " KB, saved)"],
    ["Arka plan sec (kendi dosyandan)", "Pick background (from your file)"]
  ];

  function translateText(text) {
    if (LANG !== "en") return text;
    var out = String(text == null ? "" : text);
    for (var i = 0; i < EN_MAP.length; i++) {
      out = out.split(EN_MAP[i][0]).join(EN_MAP[i][1]);
    }
    return out;
  }

  var PROGRESS_STYLES = ["classic-block", "gradient", "thin", "chevron", "triangle"];

  var THEMES = {
    "orange-terminal": {
      label: "Orange Terminal",
      bg: "#000000",
      panel: "#0B0B0B",
      accent: "#FFB000",
      accent2: "#33FF66",
      text: "#F2F2F2",
      muted: "#8C8C8C"
    },
    "green-terminal": {
      label: "Green Terminal",
      bg: "#000A00",
      panel: "#041004",
      accent: "#33FF66",
      accent2: "#FFB000",
      text: "#E9FFF0",
      muted: "#7FA98A"
    },
    "red-dark-anime": {
      label: "Red / Dark Anime",
      bg: "#0D0005",
      panel: "#17030B",
      accent: "#FF2A4D",
      accent2: "#FFB000",
      text: "#FFE9EE",
      muted: "#A86A78"
    },
    "deep-dark-purple": {
      label: "Deep Dark Purple",
      bg: "#0D0618",
      panel: "#180D2B",
      accent: "#B26BFF",
      accent2: "#7C3AED",
      text: "#F3E8FF",
      muted: "#9B8AB8"
    }
  };

  var THEME_ALIASES = {
    orange: "orange-terminal",
    "orange-terminal": "orange-terminal",
    green: "green-terminal",
    "green-terminal": "green-terminal",
    red: "red-dark-anime",
    anime: "red-dark-anime",
    "dark-anime": "red-dark-anime",
    "red-dark-anime": "red-dark-anime",
    purple: "deep-dark-purple",
    "deep-purple": "deep-dark-purple",
    "dark-purple": "deep-dark-purple",
    "deep-dark-purple": "deep-dark-purple",
    dark: "deep-dark-purple",
    mor: "deep-dark-purple",
    turuncu: "orange-terminal",
    yesil: "green-terminal",
    "yeşil": "green-terminal",
    kirmizi: "red-dark-anime",
    "kırmızı": "red-dark-anime"
  };

  // Ornek wallpaper'lar (kullanici kendi linkini de verebilir: tui -wp <url>).
  var WALLPAPERS = [
    {
      id: "anime",
      label: "Anime",
      url: "https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=1920&auto=format&fit=crop"
    },
    {
      id: "city",
      label: "Sehir / Gece",
      url: "https://images.unsplash.com/photo-1514565131-fce0801e5785?q=80&w=1920&auto=format&fit=crop"
    },
    {
      id: "lofi",
      label: "Lo-fi",
      url: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?q=80&w=1920&auto=format&fit=crop"
    }
  ];

  var DEFAULT_SETTINGS = {
    themeId: "orange-terminal",
    wallpaperUrl: null,
    wallpaperOpacity: 0.35,
    hoverColor: "#7C3AED", // Buton hover rengi (kullanici degistirebilir)
    activeColor: null, // Calan sarkinin satir rengi; null = tema accent'i
    progressStyle: "classic-block",
    visualizer: false,
    lyricsMode: false
  };

  function loadSettings() {
    try {
      var raw = window.localStorage.getItem(SETTINGS_KEY);
      if (!raw) return Object.assign({}, DEFAULT_SETTINGS);
      return Object.assign({}, DEFAULT_SETTINGS, JSON.parse(raw));
    } catch (e) {
      return Object.assign({}, DEFAULT_SETTINGS);
    }
  }

  var settings = loadSettings();
  var panelRendered = false;

  function saveSettings() {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (e) { /* localStorage yoksa tema yine de o oturumda uygulanir */ }
  }

  function currentTheme() {
    return THEMES[settings.themeId] || THEMES["orange-terminal"];
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escapeCssUrl(url) {
    return String(url).replace(/["\\]/g, "\\$&");
  }

  /* =========================================================================
   * CSS BOLUMU
   * ======================================================================= */
  var CSS = `
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700;800&display=swap');

:root {
  --spotui-font: 'JetBrains Mono', ui-monospace, 'Cascadia Mono', monospace;
  --spotui-bg: #000000;
  --spotui-panel: #0B0B0B;
  --spotui-accent: #FFB000;
  --spotui-accent2: #33FF66;
  --spotui-text: #F2F2F2;
  --spotui-muted: #8C8C8C;
  --spotui-button-hover: #7C3AED;
  --spotui-active-row: #FFB000;
  --spotui-player-line: #33FF66;
  --spotui-wallpaper: none;
  --spotui-wallpaper-opacity: 0.35;
}

/* Her yer koseli (border-radius sifir).
   Fontu "*" ile zorlama: ikon fontlarini bozarsin. Sadece body'den miras ver,
   buton/baslik/input kurallari zaten JetBrains Mono kullaniyor. */
*, *::before, *::after {
  border-radius: 0 !important;
  box-sizing: border-box;
}

html, body { background: #000000 !important; }
body {
  color: var(--spotui-text) !important;
  background: var(--spotui-bg) !important;
  font-family: var(--spotui-font) !important;
  /* Sikistirilmis ust bar (24px) Deezer arama satirini kapatmasin diye icerigi it */
  padding-top: 24px !important;
}

/* Wallpaper: sayfanin arkasinda, ustune koyu perde (body::after) */
body::before {
  content: "" !important;
  position: fixed !important;
  inset: 0 !important;
  z-index: -2 !important;
  background-image: var(--spotui-wallpaper) !important;
  background-size: cover !important;
  background-position: center !important;
  background-repeat: no-repeat !important;
  opacity: var(--spotui-wallpaper-opacity) !important;
  pointer-events: none !important;
}
body::after {
  content: "" !important;
  position: fixed !important;
  inset: 0 !important;
  z-index: -1 !important;
  background: rgba(0, 0, 0, 0.62) !important;
  pointer-events: none !important;
}

/* Wallpaper'i #dzr-app konteynerinin arka planina bagla.
   (body::before negatif z-index ile body'nin kendi renginin ALTINDA kaliyor, gorunmuyordu.) */
html[data-spotui-has-wallpaper="true"] #dzr-app {
  background-image:
    linear-gradient(rgba(0, 0, 0, var(--spotui-wallpaper-dim, 0.6)), rgba(0, 0, 0, var(--spotui-wallpaper-dim, 0.6))),
    var(--spotui-wallpaper) !important;
  background-size: cover !important;
  background-position: center !important;
  background-repeat: no-repeat !important;
  background-attachment: fixed !important;
}

/* Ana alanlar saydam; kartlar/pencereler gorunsun diye */
main {
  background: transparent !important;
}
/* Sidebar'i saydam yapma: okunamaz/bozuk gorunuyor. Deezer'in kendi zemininde kalsin. */

/* Basliklar terminal gibi */
h1, h2, h3, h4 {
  font-family: var(--spotui-font) !important;
  font-weight: 800 !important;
  letter-spacing: 0.04em !important;
  color: var(--spotui-accent) !important;
}

a { color: var(--spotui-accent) !important; }
a:hover { color: var(--spotui-accent2) !important; }

/* Butonlar: siyah zemin, yesil cerceve; hover rengi ayardan gelir (varsayilan mor).
   [class*="button"] gibi genis seciciler kullanma: buton gruplarini da kutular, UI bozulur. */
button, a[role="button"] {
  background: #000000 !important;
  color: var(--spotui-text) !important;
  border: 1px solid var(--spotui-accent2) !important;
  font-family: var(--spotui-font) !important;
  font-weight: 600 !important;
  border-radius: 0 !important;
  box-shadow: none !important;
}
button:hover, a[role="button"]:hover {
  background: var(--spotui-button-hover) !important;
  color: #FFFFFF !important;
  border-color: var(--spotui-button-hover) !important;
}
button:active { transform: translate(1px, 1px) !important; }
button:disabled { opacity: 0.4 !important; }

input, textarea, select {
  background: #000000 !important;
  color: var(--spotui-text) !important;
  border: 1px solid var(--spotui-accent2) !important;
  font-family: var(--spotui-font) !important;
  border-radius: 0 !important;
  outline: none !important;
}
input:focus, textarea:focus {
  border-color: var(--spotui-accent) !important;
  box-shadow: 0 0 0 1px var(--spotui-accent) !important;
}
::placeholder { color: var(--spotui-muted) !important; }

/* Kartlar: hafif terminal cercevesi. Her section/panel'e kutu cizmek UI'yi bozar;
   sadece gercek kartlara, yumusak cerceve ile uygula. */
main [class*="card" i] {
  background: var(--spotui-panel) !important;
  background: color-mix(in srgb, var(--spotui-panel) 92%, transparent) !important;
  border: 1px solid color-mix(in srgb, var(--spotui-accent2) 45%, transparent) !important;
  border-radius: 0 !important;
  box-shadow: 2px 2px 0 rgba(0, 0, 0, 0.4) !important;
}

/* Modal / menu / popover: resmi koyu kutu, yesil cizgi */
[role="dialog"],
[role="menu"],
[class*="modal" i] {
  background: #000000 !important;
  border: 1px solid var(--spotui-accent2) !important;
  border-radius: 0 !important;
  box-shadow: 8px 8px 0 rgba(0, 0, 0, 0.65), 0 0 0 1px #000000 !important;
  color: var(--spotui-text) !important;
}

/* Sarki listesi numaralari: sadece gercek <ol> listelerinde.
   TrackList genel secicisi baslikla cakisan "01" gibi artiklar uretiyordu (BUG 1). */
main ol { counter-reset: spotui-track !important; }
main ol > li {
  counter-increment: spotui-track !important;
  border-bottom: 1px solid rgba(51, 255, 102, 0.18) !important;
}
main ol > li::before {
  content: counter(spotui-track, decimal-leading-zero) !important;
  color: var(--spotui-accent2) !important;
  font-family: var(--spotui-font) !important;
  font-weight: 700 !important;
  margin-right: 12px !important;
  min-width: 2ch !important;
}
main ol > li:hover {
  background: rgba(255, 176, 0, 0.10) !important;
}

/* BUG 1: Calma sirasi (queue) listesindeki X (remove) butonlarini gizle.
   Kalp ve "..." kalir; popup kapatma X'lerine dokunma (onlar button degil/sektor farkli). */
[data-testid*="remove" i][data-testid*="queue" i],
button[aria-label*="kuyruktan" i],
[class*="queue" i] button[aria-label*="remove" i],
[class*="queue" i] button[aria-label*="kaldır" i],
[class*="queue" i] button[aria-label*="çıkar" i],
[class*="Queue"] button[aria-label*="remove" i] {
  display: none !important;
}

/* Calan sarki satiri: kullanicinin sectigi renk (ayar: activeColor) */
[aria-current="true"],
[class*="activeTrack" i],
[class*="playingTrack" i],
[class*="currentTrack" i],
[class*="isPlaying" i] {
  background: var(--spotui-active-row) !important;
  color: #000000 !important;
  font-weight: 700 !important;
}
[aria-current="true"] *, [class*="activeTrack" i] *, [class*="playingTrack" i] * {
  color: #000000 !important;
}

/* Ince, yesil kaydirma cubugu */
* { scrollbar-width: thin !important; scrollbar-color: var(--spotui-accent2) #000000 !important; }
::-webkit-scrollbar { width: 6px !important; height: 6px !important; }
::-webkit-scrollbar-track { background: #000000 !important; }
::-webkit-scrollbar-thumb { background: var(--spotui-accent2) !important; border-radius: 0 !important; }
::-webkit-scrollbar-thumb:hover { background: var(--spotui-accent) !important; }

/* Player bar (en alttaki oynatma cubugu): ustte yesil cizgi.
   Gercek secici: #page_player / [data-testid="miniplayer_container"] (diag ile dogrulandi) */
#page_player,
[data-testid="miniplayer_container"],
footer,
[class*="playerbar" i],
[class*="player-bar" i],
[class*="bottombar" i] {
  background: #000000 !important;
  border-top: 2px solid var(--spotui-player-line) !important;
  box-shadow: 0 -4px 24px rgba(51, 255, 102, 0.15) !important;
}

/* Player'in KENDI progress barini stillendir (ayri metin bar yok).
   Dolgu yuzdesini JS --spotui-progress-fill ile gunceller; ustune blok deseni biner. */
input[data-testid="progress_bar"] {
  -webkit-appearance: none !important;
  appearance: none !important;
  height: 6px !important;
  background:
    repeating-linear-gradient(90deg, rgba(0, 0, 0, 0.55) 0 2px, rgba(0, 0, 0, 0) 2px 12px),
    linear-gradient(90deg, var(--spotui-accent2) var(--spotui-progress-fill, 0%), rgba(140, 140, 140, 0.45) var(--spotui-progress-fill, 0%)) !important;
  border: 0 !important;
  cursor: pointer !important;
  outline: none !important;
}
input[data-testid="progress_bar"]::-webkit-slider-thumb {
  -webkit-appearance: none !important;
  width: 12px !important;
  height: 12px !important;
  background: var(--spotui-accent) !important;
  border: 1px solid #000000 !important;
  border-radius: 0 !important;
  cursor: pointer !important;
}
input[data-testid="progress_bar"]::-moz-range-thumb {
  width: 12px !important;
  height: 12px !important;
  background: var(--spotui-accent) !important;
  border: 1px solid #000000 !important;
  border-radius: 0 !important;
  cursor: pointer !important;
}
input[data-testid="progress_bar"]::-moz-range-track {
  background: transparent !important;
}

/* Deezer logosu koyu zeminde gorunsun diye ters cevir */
[class*="logo" i] img, [class*="logo" i] svg,
img[alt*="Deezer" i], img[alt*="deezer" i] {
  filter: invert(1) !important;
}

/* Sarki sozleri (native): ortala, aktif satir tema renginde+buyuk, digerleri gri.
   NOT: #dzr-app altina sinirla; html'deki kendi spotui-lyrics-mode class'imiz
   [class*="lyric"] ile eslesip tum sayfayi etkilerdi.
   Native soz sayfasinin parlak mavi zemini de tema zeminine cekilir. */
#dzr-app [class*="lyrics" i], #dzr-app [data-testid*="lyric" i] {
  text-align: center !important;
  font-family: var(--spotui-font) !important;
  /* Zemin rengini burada boyama: gizli soz konteyneri ana menuyu kapatarak
     wallpaper'i gizler. Zemini JS (paintLyricsBackground) sadece soz
     gercekten acikken ve gorunurken boyar. */
}
#dzr-app [class*="lyrics" i] p, #dzr-app [class*="lyrics" i] [class*="line" i],
#dzr-app [data-testid*="lyric" i] p {
  color: var(--spotui-muted) !important;
  font-size: 15px !important;
  line-height: 1.9 !important;
  text-align: center !important;
}
#dzr-app [class*="lyrics" i] [class*="active" i],
#dzr-app [class*="lyrics" i] [aria-current="true"],
#dzr-app [data-testid*="lyric" i] [class*="active" i],
#dzr-app [data-testid*="lyric" i] [aria-current="true"] {
  color: var(--spotui-accent) !important;
  font-size: 26px !important;
  font-weight: 800 !important;
  text-align: center !important;
}
html.spotui-lyrics-mode #dzr-app [class*="lyrics" i] {
  display: block !important;
  margin-left: auto !important;
  margin-right: auto !important;
  max-width: 760px !important;
}

/* Native soz ekrani: tam ekran + arkada blur'lu wallpaper (mavi zemin yerine).
   Gercek secici: div.player-lyrics-full (diag ile dogrulandi).
   ::before kullaniyoruz cunku React, JS ile ekledigimiz katmanlari siliyor. */
.player-lyrics-full {
  position: fixed !important;
  inset: 0 !important;
  width: 100% !important;
  height: 100% !important;
  z-index: 2147482000 !important;
  max-width: none !important;
  transform: none !important;
  /* BUG 3: Panelin kendi zeminine wallpaper'i (karartmali) koy; ana sayfa
     kapanir, wallpaper gorunur. Wallpaper yoksa tema rengi kalir. */
  background: linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.5)), var(--spotui-wallpaper) var(--spotui-bg) !important;
  background-size: cover !important;
  background-position: center !important;
}

/* Lyrics tam ekrandayken altta player kontrolleri (native player'a bagli) */
#spotui-lyrics-controls {
  position: fixed !important;
  left: 50% !important;
  transform: translateX(-50%) !important;
  bottom: 92px !important;
  z-index: 2147482001 !important;
  display: none !important;
  align-items: center !important;
  gap: 14px !important;
  background: rgba(0, 0, 0, 0.82) !important;
  border: 1px solid var(--spotui-accent2) !important;
  padding: 8px 14px !important;
}
#spotui-lyrics-controls.spotui-visible { display: flex !important; }
#spotui-lyrics-controls button {
  width: 40px !important;
  height: 34px !important;
  font-size: 14px !important;
  cursor: pointer !important;
}
#spotui-lyrics-seek {
  -webkit-appearance: none !important;
  appearance: none !important;
  width: min(420px, 44vw) !important;
  height: 6px !important;
  background:
    repeating-linear-gradient(90deg, rgba(0, 0, 0, 0.55) 0 2px, rgba(0, 0, 0, 0) 2px 12px),
    linear-gradient(90deg, var(--spotui-accent2) var(--spotui-progress-fill, 0%), rgba(140, 140, 140, 0.45) var(--spotui-progress-fill, 0%)) !important;
  border: 0 !important;
  cursor: pointer !important;
  outline: none !important;
}
#spotui-lyrics-seek::-webkit-slider-thumb {
  -webkit-appearance: none !important;
  width: 12px !important;
  height: 12px !important;
  background: var(--spotui-accent) !important;
  border: 1px solid #000000 !important;
  border-radius: 0 !important;
  cursor: pointer !important;
}
#spotui-lyrics-seek::-moz-range-thumb {
  width: 12px !important;
  height: 12px !important;
  background: var(--spotui-accent) !important;
  border: 1px solid #000000 !important;
  border-radius: 0 !important;
  cursor: pointer !important;
}

/* ---- Bizim ekledigimiz arayuz ---- */

/* Ust terminal bar */
#spotui-topbar {
  position: fixed !important;
  top: 0 !important; left: 0 !important; right: 0 !important;
  height: 24px !important;
  z-index: 2147483000 !important;
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
  padding: 0 10px !important;
  background: #000000 !important;
  border-bottom: 1px solid var(--spotui-accent2) !important;
  color: var(--spotui-text) !important;
  font-family: var(--spotui-font) !important;
  font-size: 12px !important;
  white-space: nowrap !important;
  overflow: hidden !important;
}
#spotui-topbar .spotui-prompt { color: var(--spotui-accent2) !important; font-weight: 700 !important; }
#spotui-topbar .spotui-bar-sep { color: var(--spotui-muted) !important; }
#spotui-topbar button {
  background: transparent !important;
  border: 0 !important;
  color: var(--spotui-accent) !important;
  font-family: var(--spotui-font) !important;
  font-size: 12px !important;
  font-weight: 700 !important;
  padding: 1px 1px !important;
  cursor: pointer !important;
  box-shadow: none !important;
}
#spotui-topbar button:hover {
  background: transparent !important;
  color: var(--spotui-accent2) !important;
  text-decoration: underline !important;
}

/* Yanip sonen imlec */
.spotui-cursor {
  display: inline-block !important;
  width: 7px !important;
  height: 11px !important;
  background: var(--spotui-accent) !important;
  vertical-align: middle !important;
  animation: spotui-blink 1s step-end infinite !important;
  flex: 0 0 auto !important;
}
@keyframes spotui-blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }

/* Buyuk turuncu logo yazisi (wallpaper ustunde pencere basligi hissi) */
#spotui-hero-logo {
  position: fixed !important;
  top: 46px !important;
  left: 50% !important;
  transform: translateX(-50%) !important;
  z-index: 1 !important;
  pointer-events: none !important;
  font-family: var(--spotui-font) !important;
  font-size: 40px !important;
  font-weight: 800 !important;
  letter-spacing: 10px !important;
  color: var(--spotui-accent) !important;
  text-shadow: 3px 3px 0 #000000 !important;
  opacity: 0.9 !important;
}
@media (max-height: 620px) { #spotui-hero-logo { display: none !important; } }

/* Alt sag kucuk imza */
#spotui-footer-credit {
  position: fixed !important;
  right: 12px !important;
  bottom: 88px !important;
  z-index: 2147482999 !important;
  pointer-events: none !important;
  color: var(--spotui-muted) !important;
  font-family: var(--spotui-font) !important;
  font-size: 11px !important;
  letter-spacing: 1px !important;
}

/* Komut paneli */
#spotui-command-panel {
  position: fixed !important;
  top: 30px !important;
  right: 14px !important;
  width: min(520px, 94vw) !important;
  z-index: 2147483001 !important;
  background: #000000 !important;
  border: 1px solid var(--spotui-accent2) !important;
  box-shadow: 10px 10px 0 rgba(0, 0, 0, 0.65) !important;
  color: var(--spotui-text) !important;
  font-family: var(--spotui-font) !important;
  font-size: 13px !important;
  padding: 12px !important;
}
#spotui-command-panel[hidden] { display: none !important; }
#spotui-command-panel .spotui-panel-title {
  display: flex !important; justify-content: space-between !important; align-items: center !important;
  color: var(--spotui-accent2) !important; font-weight: 700 !important; margin-bottom: 10px !important;
}
#spotui-panel-close {
  background: #000 !important; color: var(--spotui-accent) !important;
  border: 1px solid var(--spotui-accent2) !important; cursor: pointer !important;
  font-family: var(--spotui-font) !important; padding: 0 8px !important;
}
#spotui-panel-close:hover { background: var(--spotui-button-hover) !important; color: #fff !important; }
#spotui-wp-pick-btn {
  margin-bottom: 10px !important;
  padding: 6px 10px !important;
  cursor: pointer !important;
  font-size: 12px !important;
}
#spotui-command-form { display: flex !important; gap: 8px !important; }
#spotui-command-input { flex: 1 !important; padding: 8px !important; font-size: 13px !important; }
#spotui-command-output {
  margin-top: 10px !important; white-space: pre-wrap !important;
  color: var(--spotui-text) !important; max-height: 40vh !important; overflow: auto !important;
}
#spotui-command-output .spotui-dim { color: var(--spotui-muted) !important; }
#spotui-command-output button, #spotui-command-list button {
  margin: 4px 6px 0 0 !important; padding: 4px 10px !important; cursor: pointer !important;
  font-size: 12px !important;
}
#spotui-command-output button:hover, #spotui-command-list button:hover {
  background: var(--spotui-accent) !important; color: #000 !important;
}

/* Metin progress bar: ████████░░░░░░░░ (asagidaki JS tarafindan doldurulur) */
#spotui-text-progress {
  font-family: var(--spotui-font) !important;
  font-size: 13px !important;
  letter-spacing: 2px !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  color: var(--spotui-muted) !important;
  text-align: center !important;
  padding: 3px 8px !important;
  background: rgba(0, 0, 0, 0.85) !important;
  border: 1px solid var(--spotui-accent2) !important;
}
#spotui-text-progress.spotui-progress-fixed {
  position: fixed !important;
  left: 50% !important;
  transform: translateX(-50%) !important;
  bottom: 96px !important;
  z-index: 2147482998 !important;
  max-width: 92vw !important;
}
#spotui-text-progress .spotui-filled { color: var(--spotui-accent2) !important; }
#spotui-text-progress[data-style="thin"] { letter-spacing: 0 !important; font-size: 16px !important; }
#spotui-text-progress[data-style="thin"] .spotui-head { color: var(--spotui-accent) !important; }
#spotui-text-progress[data-style="chevron"] { letter-spacing: 1px !important; }
#spotui-text-progress[data-style="triangle"] .spotui-filled { color: var(--spotui-accent) !important; }

/* Gorsellestirici (visualizer): 7 cubuk, animasyonlu */
#spotui-visualizer {
  position: fixed !important;
  left: 50% !important;
  transform: translateX(-50%) !important;
  bottom: 128px !important;
  z-index: 2147482998 !important;
  display: none !important;
  align-items: flex-end !important;
  gap: 4px !important;
  height: 34px !important;
  padding: 6px 10px !important;
  background: rgba(0, 0, 0, 0.85) !important;
  border: 1px solid var(--spotui-accent2) !important;
}
html.spotui-visualizer #spotui-visualizer { display: flex !important; }
#spotui-visualizer span {
  width: 5px !important;
  background: var(--spotui-accent2) !important;
  animation: spotui-viz 0.7s ease-in-out infinite alternate !important;
}
#spotui-visualizer span:nth-child(1) { height: 40%; animation-delay: 0s !important; }
#spotui-visualizer span:nth-child(2) { height: 80%; animation-delay: 0.12s !important; }
#spotui-visualizer span:nth-child(3) { height: 55%; animation-delay: 0.24s !important; }
#spotui-visualizer span:nth-child(4) { height: 95%; animation-delay: 0.06s !important; }
#spotui-visualizer span:nth-child(5) { height: 65%; animation-delay: 0.31s !important; }
#spotui-visualizer span:nth-child(6) { height: 85%; animation-delay: 0.18s !important; }
#spotui-visualizer span:nth-child(7) { height: 45%; animation-delay: 0.4s !important; }
@keyframes spotui-viz {
  from { transform: scaleY(0.35); }
  to { transform: scaleY(1); }
}
`;

  /* =========================================================================
   * UYGULAMA: temalar, wallpaper, progress bar, komutlar
   * ======================================================================= */

  function applySettings() {
    var theme = currentTheme();
    var root = document.documentElement;
    root.style.setProperty("--spotui-bg", theme.bg);
    root.style.setProperty("--spotui-panel", theme.panel);
    root.style.setProperty("--spotui-accent", theme.accent);
    root.style.setProperty("--spotui-accent2", theme.accent2);
    root.style.setProperty("--spotui-text", theme.text);
    root.style.setProperty("--spotui-muted", theme.muted);
    root.style.setProperty("--spotui-button-hover", settings.hoverColor || DEFAULT_SETTINGS.hoverColor);
    root.style.setProperty("--spotui-active-row", settings.activeColor || theme.accent);
    root.style.setProperty("--spotui-player-line", theme.accent2);
    root.style.setProperty(
      "--spotui-wallpaper",
      settings.wallpaperUrl ? 'url("' + escapeCssUrl(settings.wallpaperUrl) + '")' : "none"
    );
    root.style.setProperty("--spotui-wallpaper-opacity", String(settings.wallpaperOpacity));
    root.style.setProperty("--spotui-wallpaper-dim", String(Math.round((1 - settings.wallpaperOpacity) * 100) / 100));
    root.dataset.spotuiHasWallpaper = settings.wallpaperUrl ? "true" : "false";
    root.dataset.spotuiTheme = settings.themeId;
    root.dataset.spotuiProgress = settings.progressStyle;
    root.classList.toggle("spotui-visualizer", !!settings.visualizer);
    root.classList.toggle("spotui-lyrics-mode", !!settings.lyricsMode);
  }

  function resolveThemeId(id) {
    if (!id) return null;
    var key = String(id).toLowerCase().trim();
    return THEME_ALIASES[key] || (THEMES[key] ? key : null);
  }

  function applyTheme(id) {
    var resolved = resolveThemeId(id);
    if (!resolved) return false;
    settings.themeId = resolved;
    saveSettings();
    applySettings();
    return true;
  }

  // Wallpaper: tui -wp <url> [-o <opacity>] / tui -wp off
  function setWallpaper(url, options) {
    var opacity = settings.wallpaperOpacity;
    if (typeof options === "number") opacity = options;
    else if (options && typeof options.opacity !== "undefined") opacity = options.opacity;

    if (!url || String(url).toLowerCase() === "off") {
      settings.wallpaperUrl = null;
    } else {
      var clean = String(url).trim().replace(/\s+/g, "");
      if (!/^(https?:|data:|blob:|\/|\.\/)/i.test(clean)) {
        // Bilinmeyen format: yine de dene ama http degilse kullanici uyansin diye panelden haber ver
        panelSay("Wallpaper adresi http/https ile baslamiyor olabilir: " + clean);
      }
      settings.wallpaperUrl = clean;
    }

    var value = parseFloat(opacity);
    if (!isNaN(value)) {
      if (value > 1) value = value / 100; // 0-100 girilirse yuzdeye cevir
      settings.wallpaperOpacity = Math.min(1, Math.max(0, value));
    }

    saveSettings();
    applySettings();
    return settings.wallpaperUrl;
  }

  // Kullanici kendi bilgisayarindan resim secsin: dosyayi oku, arka plan yap.
  function applyWallpaperFileRaw(file) {
    var reader = new FileReader();
    reader.onload = function () {
      setWallpaper(String(reader.result || ""));
      if (file.size > 2 * 1024 * 1024) {
        panelSay("Arka plan ayarlandi (" + Math.round(file.size / 1024) + " KB). Bu buyuklukte kalici kaydedilemeyebilir; bu oturumda gecerlidir.");
      } else {
        panelSay("Arka plan ayarlandi: " + file.name);
      }
    };
    reader.onerror = function () { panelSay("Dosya okunamadi."); };
    reader.readAsDataURL(file);
  }

  // Buyuk dosyalari oldugu gibi saklamak localStorage kotasini (~5 MB) asiyor:
  // 5 MB resim base64'te ~6,7 MB olur ve kaydedilemez. Cozum: resmi canvas'ta
  // 1920px'e kucultup JPEG'e cevirmek (tipik 300-900 KB) -> her boyutta kalici olur.
  function readWallpaperFile(file) {
    if (!file || !file.type || file.type.indexOf("image/") !== 0) {
      panelSay("Lutfen bir resim dosyasi sec (jpg/png/webp).");
      return;
    }
    // Kucuk dosya ve GIF'lerde oldugu gibi uygula (GIF'te animasyon kalsin).
    if (file.size <= 512 * 1024 || file.type === "image/gif") {
      applyWallpaperFileRaw(file);
      return;
    }
    var objectUrl = window.URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      try {
        var maxDim = 1920;
        var srcW = img.naturalWidth || img.width;
        var srcH = img.naturalHeight || img.height;
        var scale = Math.min(1, maxDim / Math.max(srcW, srcH));
        var canvas = document.createElement("canvas");
        canvas.width = Math.round(srcW * scale);
        canvas.height = Math.round(srcH * scale);
        var ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        window.URL.revokeObjectURL(objectUrl);
        var dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        setWallpaper(dataUrl);
        panelSay("Arka plan ayarlandi: " + file.name + " (" + Math.round(file.size / 1024) + " KB -> " + Math.round(dataUrl.length * 0.75 / 1024) + " KB, kalici)");
      } catch (err) {
        window.URL.revokeObjectURL(objectUrl);
        applyWallpaperFileRaw(file);
      }
    };
    img.onerror = function () {
      window.URL.revokeObjectURL(objectUrl);
      applyWallpaperFileRaw(file);
    };
    img.src = objectUrl;
  }

  function findAudio() {
    return document.querySelector("audio");
  }

  function clickFirst(selectors) {
    for (var i = 0; i < selectors.length; i++) {
      var el = document.querySelector(selectors[i]);
      if (el) { el.click(); return true; }
    }
    return false;
  }

  function panelSay(message) {
    openPanel();
    var out = document.getElementById("spotui-command-output");
    if (out) out.textContent = translateText(message);
    panelRendered = true;
  }

  function openPanel() {
    var panel = document.getElementById("spotui-command-panel");
    if (!panel) return;
    panel.hidden = false;
    var input = document.getElementById("spotui-command-input");
    if (input) input.focus();
  }

  function closePanel() {
    var panel = document.getElementById("spotui-command-panel");
    if (panel) panel.hidden = true;
  }

  function collectTrackTitles(limit) {
    var selectors = [
      '[class*="queue" i] [class*="title" i]',
      '[class*="Queue"] [class*="title"]',
      '[class*="trackrow" i]',
      '[class*="track-row" i]',
      "main ol > li",
      'main [role="listitem"]',
      'main [class*="track" i]'
    ];
    var seen = {};
    var titles = [];
    for (var s = 0; s < selectors.length && titles.length < limit; s++) {
      var nodes = document.querySelectorAll(selectors[s]);
      for (var i = 0; i < nodes.length && titles.length < limit; i++) {
        var text = (nodes[i].textContent || "").replace(/\s+/g, " ").trim();
        if (text.length < 2 || text.length > 140) continue;
        var key = text.toLowerCase();
        if (seen[key]) continue;
        seen[key] = true;
        titles.push(text);
      }
    }
    return titles;
  }

  function showHelp() {
    openPanel();
    var out = document.getElementById("spotui-command-output");
    if (!out) return;
    var buttons = BAR_COMMANDS.concat(["playlist", "queue"])
      .map(function (c) {
        return '<button type="button" data-cmd="' + c + '">' + c + "</button>";
      })
      .join("");
    out.innerHTML =
      '<div class="spotui-dim">Komutlar:</div>' + buttons +
      '<div style="margin-top:10px" class="spotui-dim">' +
      "tui -wp &lt;url&gt; [-o &lt;opacity&gt;] &nbsp;|&nbsp; tui -wp off<br>" +
      "tui -t pull &lt;theme_id&gt;<br>" +
      "Tema ornekleri: orange-terminal, green-terminal, red-dark-anime, deep-dark-purple<br>" +
      "Progress stilleri: " + escapeHtml(PROGRESS_STYLES.join(", ")) +
      "</div>";
    out.innerHTML = translateText(out.innerHTML);
    panelRendered = true;
  }

  function showThemes() {
    openPanel();
    var out = document.getElementById("spotui-command-output");
    if (!out) return;
    var themeButtons = Object.keys(THEMES)
      .map(function (id) {
        return '<button type="button" data-theme="' + id + '">' + escapeHtml(THEMES[id].label) + "</button>";
      })
      .join("");
    var wpButtons = '<button type="button" data-wp-pick="1">Kendi dosyandan sec...</button>' + WALLPAPERS
      .map(function (w) {
        return '<button type="button" data-wallpaper="' + escapeHtml(w.url) + '">' + escapeHtml(w.label) + "</button>";
      })
      .join("");
    out.innerHTML =
      '<div class="spotui-dim">Temalar (tui -t pull &lt;id&gt;):</div>' + themeButtons +
      '<div class="spotui-dim" style="margin-top:10px">Ornek wallpaperlar:</div>' + wpButtons;
    out.innerHTML = translateText(out.innerHTML);
    panelRendered = true;
  }

  function focusSearch(query) {
    var input =
      document.querySelector('input[type="search"]') ||
      document.querySelector('input[placeholder*="search" i]') ||
      document.querySelector('input[placeholder*="Search" i]') ||
      document.querySelector('input[name*="search" i]');
    if (!input) {
      var btn = clickFirst(['button[aria-label*="search" i]', 'a[href*="search" i]']);
      panelSay(btn ? "Arama alani aciliyor olabilir." : "Arama kutusu bu sayfada bulunamadi.");
      return;
    }
    input.focus();
    if (query) {
      try {
        var setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
        setter.call(input, query);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      } catch (e) {
        input.value = query;
      }
      panelSay('Arama kutusuna "' + query + '" yazildi. Enter ile ara.');
    } else {
      panelSay("Arama kutusu odaklandi.");
    }
  }

  var lastActiveLeaf = null;
  var lyricsManualFrozen = false;

  function findNativeLyricsRoot() {
    // BUG 2: Genel [class*="lyrics"] secimi satir butonlarina da denk gelip
    // kontrol cubugunu hayalet gibi gosteriyordu. Gercek soz ekrani tek:
    // .player-lyrics-full (diag ile dogrulandi). Sadece onu kabul et.
    var el = document.querySelector(".player-lyrics-full");
    if (!el) return null;
    var rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
    if (!rect || rect.width <= 50 || rect.height <= 50) return null;
    // Kapali panel transform ile ekran disina kaydirilmis olabilir; o zaman yok say.
    if (rect.bottom <= 0 || rect.top >= window.innerHeight || rect.right <= 0 || rect.left >= window.innerWidth) return null;
    // Kapali panel opacity:0 ile monte kalabilir; gorunmuyorsa yok say.
    var elOpacity = 1;
    try { elOpacity = parseFloat(getComputedStyle(el).opacity); } catch (e) { elOpacity = 1; }
    if (!(elOpacity > 0.1)) return null;
    return el;
  }

  // BUG 1 (JS destegi): queue satirlarindaki X butonlarini gizle.
  function hideQueueRemoveButtons() {
    var btns = document.querySelectorAll(
      'button[data-testid*="remove" i][data-testid*="queue" i], ' +
      'button[aria-label*="kuyruktan" i], ' +
      '[class*="queue" i] button[aria-label*="remove" i], ' +
      '[class*="queue" i] button[aria-label*="kaldır" i], ' +
      '[class*="queue" i] button[aria-label*="çıkar" i]'
    );
    for (var i = 0; i < btns.length; i++) {
      btns[i].style.setProperty("display", "none", "important");
    }
  }

  // Native soz ekraninin parlak zeminini (kapak rengi) tema rengine cevir:
  // soz kokunden #dzr-app'e kadar ata zincirindeki opak zeminleri boya.
  function paintLyricsBackground() {
    var rootEl = findNativeLyricsRoot();
    if (!rootEl) return;
    var node = rootEl.parentElement;
    while (node && node.id !== "dzr-app") {
      var bg = "";
      var bgImg = "";
      try {
        var nodeCs = getComputedStyle(node);
        bg = nodeCs.backgroundColor;
        bgImg = nodeCs.backgroundImage;
      } catch (e) { bg = ""; bgImg = ""; }
      var hasOpaqueBg = bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent";
      var hasBgImage = bgImg && bgImg !== "none";
      if (hasOpaqueBg || hasBgImage) {
        // BUG 3: Katmani boyama, temizle: #dzr-app'teki wallpaper gorunsun.
        node.style.setProperty("background-color", "transparent", "important");
        if (hasBgImage) node.style.setProperty("background-image", "none", "important");
      }
      node = node.parentElement;
    }
    // Mavi zemin kardes katmanda (backdrop) olabilir: overlay panelini bul,
    // icindeki opak zeminleri seffaf yap ki wallpaper gorunsun (BUG 3).
    var panelNode = rootEl;
    var panelFound = null;
    while (panelNode && panelNode !== document.body) {
      var pr = panelNode.getBoundingClientRect ? panelNode.getBoundingClientRect() : null;
      if (pr && pr.width > 600 && pr.height > 350) { panelFound = panelNode; break; }
      panelNode = panelNode.parentElement;
    }
    if (panelFound && panelFound.id !== "dzr-app") {
      var panelAll = panelFound.querySelectorAll("*");
      for (var pi = 0; pi < panelAll.length; pi++) {
        var pel = panelAll[pi];
        if (pel.id === "spotui-lyrics-bg") continue;
        var pcs = null;
        try { pcs = getComputedStyle(pel); } catch (e4) { pcs = null; }
        if (!pcs) continue;
        var pHasImg = pcs.backgroundImage && pcs.backgroundImage !== "none";
        var pHasColor = pcs.backgroundColor && pcs.backgroundColor !== "rgba(0, 0, 0, 0)" && pcs.backgroundColor !== "transparent";
        if (pHasImg || pHasColor) {
          pel.style.setProperty("background-color", "transparent", "important");
          if (pHasImg) pel.style.setProperty("background-image", "none", "important");
        }
      }
    }
    // Tam ekran: Deezer inline style'i CSS'i eziyor olabilir; !important ile JS'den zorla.
    var fullEl = document.querySelector(".player-lyrics-full");
    if (fullEl) {
      fullEl.style.setProperty("position", "fixed", "important");
      fullEl.style.setProperty("inset", "0", "important");
      fullEl.style.setProperty("width", "100%", "important");
      fullEl.style.setProperty("height", "100%", "important");
      fullEl.style.setProperty("z-index", "2147482000", "important");
      fullEl.style.setProperty("max-width", "none", "important");
      fullEl.style.setProperty("transform", "none", "important");
    }
    // Aktif satiri bul: Deezer aktif satiri kapsayicinin merkezine getirir.
    // Satirlar [role="group"] icinde <p> olarak durur (diag ile dogrulandi).
    // Once aria-current/active isareti, yoksa merkeze en yakin satir.
    var lineGroups = rootEl.querySelectorAll('[role="group"]');
    var lineEls = [];
    for (var lg = 0; lg < lineGroups.length; lg++) {
      if ((lineGroups[lg].textContent || "").trim().length > 1) lineEls.push(lineGroups[lg]);
    }
    if (!lineEls.length) {
      var leafCandidates = rootEl.querySelectorAll("p, div, span");
      for (var li2 = 0; li2 < leafCandidates.length; li2++) {
        var leafEl = leafCandidates[li2];
        if (leafEl.childElementCount === 0 && (leafEl.textContent || "").trim().length > 1) lineEls.push(leafEl);
      }
    }
    if (lineEls.length) {
      // Onceki stillerimizi temizle (satir + icindeki <p>).
      for (var lc0 = 0; lc0 < lineEls.length; lc0++) {
        var clearTargets = [lineEls[lc0]];
        var clearPs = lineEls[lc0].querySelectorAll ? lineEls[lc0].querySelectorAll("p") : [];
        for (var cp = 0; cp < clearPs.length; cp++) clearTargets.push(clearPs[cp]);
        for (var ct = 0; ct < clearTargets.length; ct++) {
          clearTargets[ct].style.removeProperty("color");
          clearTargets[ct].style.removeProperty("font-size");
          clearTargets[ct].style.removeProperty("font-weight");
          clearTargets[ct].style.removeProperty("opacity");
        }
      }
      var best = null;
      for (var la = 0; la < lineEls.length; la++) {
        if (lineEls[la].closest && lineEls[la].closest('[aria-current="true"], [class*="active" i], [class*="current" i]')) { best = lineEls[la]; break; }
      }
      // Manuel kaydirma: kullanici sozleri eliyle kaydirirsa vurguyu dondur;
      // merkez o an baska satiri isaret etse bile aktif satir zıplamasın.
      if (!best && lastActiveLeaf && lyricsManualFrozen && lineEls.indexOf(lastActiveLeaf) >= 0) {
        best = lastActiveLeaf;
      }
      if (!best) {
        // Skor: etkin opacity (ata zinciri carpanlari) + kalinlik + boyut +
        // olcek + merkez yakinligi. Ilk satir basta merkezde olmayabilir;
        // merkez tek basina yetmez (bkz. scroll en ustteyse asagida ilk satir).
        var rootRect = rootEl.getBoundingClientRect();
        var centerY = rootRect.top + rootRect.height / 2;
        var bestScore = -1;
        var bestEffOp = 0;
        var bestScale = 1;
        for (var lb = 0; lb < lineEls.length; lb++) {
          var pEl = lineEls[lb].querySelector ? (lineEls[lb].querySelector("p") || lineEls[lb]) : lineEls[lb];
          var lcs = null;
          try { lcs = getComputedStyle(pEl); } catch (e5) { lcs = null; }
          if (!lcs) continue;
          var effOp = parseFloat(lcs.opacity);
          var ancNode = pEl.parentElement;
          while (ancNode && ancNode !== rootEl.parentElement) {
            try { effOp *= parseFloat(getComputedStyle(ancNode).opacity); } catch (e6) { /* yut */ }
            if (ancNode === rootEl) break;
            ancNode = ancNode.parentElement;
          }
          var scaleVal = 1;
          try {
            var gTr = getComputedStyle(lineEls[lb]).transform || "";
            var gM = String(gTr).match(/matrix3?d\(([^,]+),/);
            if (gM) scaleVal = parseFloat(gM[1]) || 1;
          } catch (e7) { scaleVal = 1; }
          var lr = lineEls[lb].getBoundingClientRect();
          var distC = lr && lr.height > 0 ? Math.abs((lr.top + lr.height / 2) - centerY) : Infinity;
          var centerBonus = Math.max(0, 1 - distC / Math.max(1, rootRect.height / 2)) * 0.5;
          var score2 = effOp * 12 + ((parseInt(lcs.fontWeight, 10) || 400) - 400) / 100 + ((parseFloat(lcs.fontSize) || 0) - 16) / 10 + Math.max(0, scaleVal - 1) * 40 + centerBonus;
          if (score2 > bestScore) { bestScore = score2; best = lineEls[lb]; bestEffOp = effOp; bestScale = scaleVal; }
        }
        // Beat/intro kapisi: hicbir satir belirgin degilse vurgu yapma, soz girisini bekle.
        if (best && bestEffOp < 0.8 && bestScale <= 1.03) best = null;
        // Sarki basi: kaydirma en ustteyse senkronize-degil bildirimi haric ilk satiri al.
        if (best && lineEls.length) {
          var scrollerEl = null;
          var scNode = lineEls[0].parentElement;
          while (scNode && scNode !== document.body) {
            if (scNode.scrollHeight > scNode.clientHeight + 4) { scrollerEl = scNode; break; }
            scNode = scNode.parentElement;
          }
          if (scrollerEl && scrollerEl.scrollTop < 8) {
            for (var fi = 0; fi < lineEls.length; fi++) {
              var ftxt = lineEls[fi].textContent || "";
              if (/senkronize|synced|sync/i.test(ftxt)) continue;
              if (ftxt.trim().length > 1) { best = lineEls[fi]; break; }
            }
          }
        }
        // Sarki sonu: kaydirma dibe dayandiysa son satirlari merkezle degil
        // native skorla sec (son iki soz / outro tekrarlari highlight alir).
        var endScroller = null;
        var endNode = lineEls[lineEls.length - 1].parentElement;
        while (endNode && endNode !== document.body) {
          if (endNode.scrollHeight > endNode.clientHeight + 4) { endScroller = endNode; break; }
          endNode = endNode.parentElement;
        }
        if (endScroller && endScroller.scrollTop + endScroller.clientHeight >= endScroller.scrollHeight - 8) {
          var tailCands = [];
          for (var tc = 0; tc < lineEls.length; tc++) {
            var ttxt = lineEls[tc].textContent || "";
            if (/lyricfind|lisanslan|©|provided by/i.test(ttxt)) continue;
            if (ttxt.trim().length > 1) tailCands.push(lineEls[tc]);
          }
          var tailPool = tailCands.slice(-2);
          var tailBest2 = null;
          var tailBestScore2 = -1;
          for (var tb2 = 0; tb2 < tailPool.length; tb2++) {
            var tpEl2 = tailPool[tb2].querySelector ? (tailPool[tb2].querySelector("p") || tailPool[tb2]) : tailPool[tb2];
            var tcs2 = null;
            try { tcs2 = getComputedStyle(tpEl2); } catch (e8) { tcs2 = null; }
            var tScore2 = 0;
            if (tcs2) {
              var tEff2 = parseFloat(tcs2.opacity);
              var tAnc2 = tpEl2.parentElement;
              while (tAnc2 && tAnc2 !== rootEl.parentElement) {
                try { tEff2 *= parseFloat(getComputedStyle(tAnc2).opacity); } catch (e9) { /* yut */ }
                if (tAnc2 === rootEl) break;
                tAnc2 = tAnc2.parentElement;
              }
              var tScale2 = 1;
              try {
                var tGTr = getComputedStyle(tailPool[tb2]).transform || "";
                var tGM = String(tGTr).match(/matrix3?d\(([^,]+),/);
                if (tGM) tScale2 = parseFloat(tGM[1]) || 1;
              } catch (e10) { tScale2 = 1; }
              tScore2 = tEff2 * 12 + ((parseInt(tcs2.fontWeight, 10) || 400) - 400) / 100 + ((parseFloat(tcs2.fontSize) || 0) - 16) / 10 + Math.max(0, tScale2 - 1) * 40;
            }
            if (tScore2 > tailBestScore2) { tailBestScore2 = tScore2; tailBest2 = tailPool[tb2]; }
          }
          if (tailBest2) best = tailBest2;
        }
      }
      lastActiveLeaf = best;
      for (var lc = 0; lc < lineEls.length; lc++) {
        var isBestLine = lineEls[lc] === best;
        var lineTargets2 = [lineEls[lc]];
        var innerPs = lineEls[lc].querySelectorAll ? lineEls[lc].querySelectorAll("p") : [];
        for (var ip2 = 0; ip2 < innerPs.length; ip2++) lineTargets2.push(innerPs[ip2]);
        for (var tt = 0; tt < lineTargets2.length; tt++) {
          if (isBestLine) {
            lineTargets2[tt].style.setProperty("color", "var(--spotui-accent)", "important");
            lineTargets2[tt].style.setProperty("opacity", "1", "important");
          } else {
            lineTargets2[tt].style.setProperty("color", "var(--spotui-muted)", "important");
            lineTargets2[tt].style.setProperty("opacity", "0.55", "important");
          }
        }
        if (isBestLine) {
          lineEls[lc].style.setProperty("font-size", "26px", "important");
          lineEls[lc].style.setProperty("font-weight", "800", "important");
          var bestP = lineEls[lc].querySelector ? lineEls[lc].querySelector("p") : null;
          if (bestP) {
            bestP.style.setProperty("font-size", "26px", "important");
            bestP.style.setProperty("font-weight", "800", "important");
          }
        }
      }
    }
  }

  // Lyrics tam ekrandayken altta gosterilen player kontrolleri.
  // Butonlar native player dugmelerine tiklar, seek native progress'e yazar.
  function ensureLyricsControls() {
    if (isShellDocument()) return null;
    ensureStyle();
    var bar = document.getElementById("spotui-lyrics-controls");
    if (bar) return bar;
    bar = document.createElement("div");
    bar.id = "spotui-lyrics-controls";
    bar.innerHTML =
      '<button type="button" data-lyrics-control="prev" aria-label="Previous">|◀</button>' +
      '<button type="button" data-lyrics-control="playpause" aria-label="Play/Pause">▶</button>' +
      '<button type="button" data-lyrics-control="next" aria-label="Next">▶|</button>' +
      '<input id="spotui-lyrics-seek" type="range" min="0" max="100" value="0" aria-label="Seek">';
    document.body.appendChild(bar);
    return bar;
  }

  function updateLyricsControls() {
    if (isShellDocument()) return;
    var bar = ensureLyricsControls();
    if (!bar) return;
    if (!findNativeLyricsRoot()) {
      bar.classList.remove("spotui-visible");
      return;
    }
    bar.classList.add("spotui-visible");
    var range = document.querySelector('[data-testid="progress_bar"]');
    var seek = document.getElementById("spotui-lyrics-seek");
    if (range && seek && seek.dataset.dragging !== "1") {
      seek.max = range.max || 100;
      seek.value = range.value || 0;
      seek.style.setProperty("--spotui-progress-fill", Math.round(getProgressRatio() * 100) + "%");
    }
    var pp = bar.querySelector('[data-lyrics-control="playpause"]');
    if (pp) {
      var nativePp = document.querySelector('#page_player [data-testid^="play_button"]');
      var isPlaying = false;
      if (nativePp) {
        var nativeTid = nativePp.getAttribute("data-testid") || "";
        var nativeAria = nativePp.getAttribute("aria-label") || "";
        isPlaying = nativeTid.indexOf("_pause") >= 0 || /duraklat/i.test(nativeAria) || /pause/i.test(nativeAria);
      }
      pp.textContent = isPlaying ? "❚❚" : "▶";
    }
  }

  function toggleLyrics() {
    // Player'in kendi soz dugmesini kullan (ayri panel icad etme).
    // Dugme Turkce olabilir: aria-label icinde "soz"/"lyric" ara, data-testid'e de bak.
    var existing = findNativeLyricsRoot();
    if (!existing) {
      var clicked = clickFirst([
        'button[data-testid*="lyric" i]',
        'button[aria-label*="lyric" i]',
        'button[aria-label*="söz" i]',
        'button[aria-label*="soz" i]',
        '[class*="lyrics" i] button'
      ]);
      if (!clicked) return "Sozler dugmesi bulunamadi. Player'daki soz simgesini kullan.";
      settings.lyricsMode = true;
    } else {
      // Ustteki lyrics tusu: manuelKaydirma dondurmesini kaldir, aktif satira odaklan.
      lyricsManualFrozen = false;
      settings.lyricsMode = true;
    }
    document.documentElement.classList.add("spotui-lyrics-mode");
    saveSettings();
    setTimeout(function () {
      var rootEl = findNativeLyricsRoot();
      if (!rootEl) return;
      var active = rootEl.querySelector('[class*="active" i], [aria-current="true"]');
      var target = active || null;
      if (!target && lastActiveLeaf && rootEl.contains(lastActiveLeaf)) target = lastActiveLeaf;
      if (!target) {
        var groupsNow = rootEl.querySelectorAll('[role="group"]');
        var rrNow = rootEl.getBoundingClientRect();
        var cyNow = rrNow.top + rrNow.height / 2;
        var bdNow = Infinity;
        for (var gi = 0; gi < groupsNow.length; gi++) {
          var gr = groupsNow[gi].getBoundingClientRect();
          if (!gr || gr.height === 0) continue;
          var gd = Math.abs((gr.top + gr.height / 2) - cyNow);
          if (gd < bdNow) { bdNow = gd; target = groupsNow[gi]; }
        }
      }
      if (target && target.scrollIntoView) target.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 500);
    return "Sarki sozleri acildi (native).";
  }

  function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        var exitPromise = document.exitFullscreen();
        if (exitPromise && exitPromise.catch) exitPromise.catch(function () {});
        return "Tam ekran kapatildi.";
      }
      var enterPromise = document.documentElement.requestFullscreen();
      if (enterPromise && enterPromise.catch) {
        enterPromise.catch(function () { panelSay("Tam ekran bu ortamda acilamadi."); });
      }
      return "Tam ekran acildi.";
    } catch (e) {
      panelSay("Tam ekran acilamadi.");
      return "";
    }
  }

  function parseCommand(input) {
    panelRendered = false;
    var raw = String(input || "").trim();
    if (!raw) return "";
    var lower = raw.toLowerCase();

    // --- tui -wp <url> [-o <opacity>] / tui -wp off ---
    if (/^tui\s+-wp\b/.test(lower) || /^wp\b/.test(lower) || /^wallpaper\b/.test(lower)) {
      var opacityMatch = raw.match(/-o\s+([\d.]+)/i);
      var withoutOpacity = raw.replace(/-o\s+[\d.]+/i, " ").trim();
      var tokens = withoutOpacity.split(/\s+/);
      // tokens[0] = "tui" | "wp" | "wallpaper"; "-wp" tokenini atla
      var urlToken = null;
      for (var i = 0; i < tokens.length; i++) {
        var t = tokens[i];
        if (t === "tui" || t === "-wp" || t === "wp" || t === "wallpaper") continue;
        urlToken = t;
        break;
      }
      if (!urlToken) {
        showThemes();
        return "Wallpaper komutu: tui -wp <url> [-o 0.4] veya tui -wp off";
      }
      if (["picker", "file", "pick", "sec", "select", "dosya"].indexOf(urlToken.toLowerCase()) >= 0) {
        openPanel();
        var pickerInput = document.getElementById("spotui-wp-file");
        if (pickerInput) { pickerInput.click(); return "Dosya secici acildi."; }
        return "Dosya secici hazir degil, birazdan tekrar dene.";
      }
      if (urlToken.toLowerCase() === "off") {
        setWallpaper(null);
        return "Wallpaper kapatildi.";
      }
      setWallpaper(urlToken, opacityMatch ? parseFloat(opacityMatch[1]) : undefined);
      return "Wallpaper ayarlandi: " + settings.wallpaperUrl + " (opaklik: " + settings.wallpaperOpacity + ")";
    }

    // --- tui -t pull <theme_id> ---
    var themePull = raw.match(/^tui\s+-t\s+pull\s+(\S+)/i);
    if (themePull) {
      if (applyTheme(themePull[1])) return "Tema uygulandi: " + settings.themeId;
      showThemes();
      return "Tema bulunamadi: " + themePull[1];
    }
    if (/^tui\s+-t\b/.test(lower)) {
      showThemes();
      return "Temalar listelendi.";
    }

    var parts = raw.split(/\s+/);
    var cmd = parts[0].toLowerCase();
    var rest = parts.slice(1).join(" ");
    var audio = findAudio();

    switch (cmd) {
      case "help":
        showHelp();
        return "Komut listesi acildi.";

      case "play":
        if (audio) {
          var p = audio.play();
          if (p && p.catch) p.catch(function () {});
          return "Oynatiliyor.";
        }
        return clickFirst(['button[aria-label*="play" i]', 'button[aria-label*="Play"]', '[data-testid*="play" i] button'])
          ? "Oynat dugmesine basildi."
          : "Oynat dugmesi bulunamadi.";

      case "pause":
        if (audio) { audio.pause(); return "Duraklatildi."; }
        return clickFirst(['button[aria-label*="pause" i]', 'button[aria-label*="Pause"]'])
          ? "Duraklat dugmesine basildi."
          : "Pause dugmesi bulunamadi.";

      case "search":
        focusSearch(rest);
        return rest ? "" : "Arama kutusu odaklandi.";

      case "lyrics":
        return toggleLyrics();

      case "theme":
        if (rest && applyTheme(rest.split(/\s+/)[0])) return "Tema uygulandi: " + settings.themeId;
        showThemes();
        return "Tema secimi acildi.";

      case "visualizer": {
        settings.visualizer = !settings.visualizer;
        saveSettings();
        applySettings();
        return settings.visualizer ? "Visualizer acildi." : "Visualizer kapandi.";
      }

      case "fullscreen":
        return toggleFullscreen();

      case "playlist":
      case "queue": {
        var titles = collectTrackTitles(12);
        openPanel();
        var out = document.getElementById("spotui-command-output");
        if (out) {
          if (titles.length) {
            out.innerHTML =
              '<div class="spotui-dim">' + (cmd === "queue" ? "Kuyruk" : "Playlist") + ":</div>" +
              titles.map(function (t, idx) { return (idx + 1) + ". " + escapeHtml(t); }).join("<br>");
          } else {
            out.textContent = "Bu sayfada sarki listesi bulunamadi. Playlist sayfasini acip tekrar dene.";
          }
          panelRendered = true;
        }
        var firstRow = document.querySelector("main ol > li, main [role='listitem']");
        if (firstRow) firstRow.scrollIntoView({ block: "center", behavior: "smooth" });
        return titles.length ? (titles.length + " sarki listelendi.") : "Liste bulunamadi.";
      }

      default:
        panelSay("Bilinmeyen komut: " + cmd + ". help yaz.");
        return "";
    }
  }

  /* ---- Metin progress bar ---- */
  var PROGRESS_MARKS = {
    "classic-block": { filled: "\u2588", empty: "\u2591" },
    gradient: { filled: "\u2588", empty: "\u2591" },
    thin: { filled: "\u2500", empty: "\u2500", head: "\u25CF" },
    chevron: { filled: "\u00BB", empty: "\u00BB" },
    triangle: { filled: "\u25B2", empty: "\u25B3" }
  };

  function getProgressRatio() {
    // Deezer'da <audio> yok; native progress bir input[type=range] (data-testid=progress_bar).
    var range = document.querySelector('[data-testid="progress_bar"]') || document.querySelector('input[type="range"]');
    if (range) {
      var rMax = parseFloat(range.getAttribute("max") || range.max);
      var rVal = parseFloat(range.value);
      if (!isNaN(rVal) && rMax > 0) return Math.min(1, Math.max(0, rVal / rMax));
    }
    var audio = findAudio();
    if (audio && isFinite(audio.duration) && audio.duration > 0) {
      return Math.min(1, Math.max(0, audio.currentTime / audio.duration));
    }
    var bar = document.querySelector('[role="progressbar"]');
    if (bar) {
      var now = parseFloat(bar.getAttribute("aria-valuenow"));
      var max = parseFloat(bar.getAttribute("aria-valuemax")) || 100;
      if (!isNaN(now) && max > 0) return Math.min(1, Math.max(0, now / max));
    }
    return 0;
  }

  // Artik ayri metin bari YOK: player'in kendi progress barini (range input)
  // stilliyoruz. Bu fonksiyon sadece native barin dolgu yuzdesini gunceller.
  function renderTextProgress() {
    var stale = document.getElementById("spotui-text-progress");
    if (stale) stale.remove();
    var range = document.querySelector('[data-testid="progress_bar"]');
    if (range) {
      var pct = Math.round(getProgressRatio() * 100);
      range.style.setProperty("--spotui-progress-fill", pct + "%");
    }
    updateLyricsControls();
    paintLyricsBackground();
  }

  function ensureTextProgress() {
    // Native player progress barini kullan; ayri element olusturma.
    renderTextProgress();
  }

  /* ---- Sayfaya bar/panel/imza ekleme ---- */
  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  // Ayni dokumanda iki kopya olusursa (or. cift enjeksiyon) fazlaliklari temizle.
  function dedupeElements(id) {
    var all = document.querySelectorAll("#" + id);
    for (var i = 1; i < all.length; i++) all[i].remove();
  }

  // Deezer kabugu, arayuzu tasiyan BUYUK bir <webview> icerir. Kabukta da bar
  // olusursa ust bar iki kez gorunur (kabuk + webview icindeki arayuz).
  // Buyuk webview tasiyan dokuman kabuktur; orada hicbir sey olusturma.
  function isShellDocument() {
    try {
      // Deezer'in kendi titlebar dokumani (titlebar.html) ayri bir BrowserView:
      // orada da bar olusursa ustte ikinci bar gorunur. Sadece ana arayuz
      // dokumani (index.html) calissin. (Tani dosyasindan dogrulandi.)
      var href = window.location.href || "";
      if (/titlebar\.html($|[?#])/.test(href)) return true;
      var wv = document.querySelector("webview");
      if (!wv) return false;
      var r = wv.getBoundingClientRect();
      return r.width > 300 && r.height > 300;
    } catch (e) {
      return false;
    }
  }

  function ensureChrome() {
    if (isShellDocument()) return;
    ["spotui-topbar", "spotui-hero-logo", "spotui-footer-credit", "spotui-visualizer", "spotui-command-panel", "spotui-text-progress", "spotui-lyrics-controls", STYLE_ID].forEach(dedupeElements);
    ensureStyle();

    if (!document.getElementById("spotui-topbar")) {
      // Ust bar metni: user@deezer:~$ help | play | pause | search | lyrics | theme | visualizer
      // (kullanici adi buz olarak gosterilir: buz@deezer:~$)
      var bar = document.createElement("div");
      bar.id = "spotui-topbar";
      var cmdHtml = BAR_COMMANDS.map(function (c, idx) {
        var sep = idx > 0 ? '<span class="spotui-bar-sep"> | </span>' : "";
        return sep + '<button type="button" data-bar-cmd="' + c + '">' + c + "</button>";
      }).join("");
      bar.innerHTML =
        '<span class="spotui-prompt">' + USERNAME + '@deezer:~$</span>' +
        "<span>" + cmdHtml + "</span>" +
        '<span class="spotui-cursor" aria-hidden="true"></span>';
      bar.title = BAR_PLACEHOLDER;
      document.body.appendChild(bar);
    }

    // Buyuk SPOTUI logo yazisi Deezer'in ust alanini kapatip UI'yi bozuyordu; kaldirildi.

    if (!document.getElementById("spotui-footer-credit")) {
      var credit = document.createElement("div");
      credit.id = "spotui-footer-credit";
      credit.textContent = "// DezTUI // BY BUZCUK";
      document.body.appendChild(credit);
    }

    if (!document.getElementById("spotui-visualizer")) {
      var viz = document.createElement("div");
      viz.id = "spotui-visualizer";
      viz.setAttribute("aria-hidden", "true");
      viz.innerHTML = "<span></span><span></span><span></span><span></span><span></span><span></span><span></span>";
      document.body.appendChild(viz);
    }

    if (!document.getElementById("spotui-command-panel")) {
      var panel = document.createElement("div");
      panel.id = "spotui-command-panel";
      panel.hidden = true;
      panel.innerHTML =
        '<div class="spotui-panel-title"><span>' + USERNAME + '@deezer:~$</span>' +
        '<button type="button" id="spotui-panel-close" aria-label="Kapat">x</button></div>' +
        '<button type="button" id="spotui-wp-pick-btn">' + (LANG === "en" ? "Pick background (from your file)" : "Arka plan sec (kendi dosyandan)") + "</button>" +
        '<input id="spotui-wp-file" type="file" accept="image/*" hidden>' +
        '<form id="spotui-command-form">' +
        '<input id="spotui-command-input" type="text" autocomplete="off" spellcheck="false" ' +
        'placeholder="help | tui -wp &lt;url&gt; -o 0.4 | tui -t pull orange-terminal">' +
        "</form>" +
        '<div id="spotui-command-output"></div>';

      panel.addEventListener("click", function (event) {
        var target = event.target;
        if (target.id === "spotui-panel-close") { closePanel(); return; }
        var cmdBtn = target.closest("[data-cmd]");
        if (cmdBtn) {
          var msg = parseCommand(cmdBtn.getAttribute("data-cmd"));
          if (msg && !panelRendered) panelSay(msg);
          return;
        }
        var themeBtn = target.closest("[data-theme]");
        if (themeBtn) {
          var tid = themeBtn.getAttribute("data-theme");
          panelSay(applyTheme(tid) ? "Tema uygulandi: " + tid : "Tema bulunamadi: " + tid);
          return;
        }
        var wpPick = target.closest("[data-wp-pick]");
        if (wpPick) {
          var fi = document.getElementById("spotui-wp-file");
          if (fi) fi.click();
          return;
        }
        var wpBtn = target.closest("[data-wallpaper]");
        if (wpBtn) {
          setWallpaper(wpBtn.getAttribute("data-wallpaper"));
          panelSay("Wallpaper ayarlandi.");
        }
      });

      var form = panel.querySelector("#spotui-command-form");
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var input = panel.querySelector("#spotui-command-input");
        var msg = parseCommand(input.value);
        if (msg && !panelRendered) panelSay(msg);
      });

      var wpFileInput = panel.querySelector("#spotui-wp-file");
      var wpPickBtn = panel.querySelector("#spotui-wp-pick-btn");
      if (wpPickBtn && wpFileInput) {
        wpPickBtn.addEventListener("click", function () { wpFileInput.click(); });
      }
      if (wpFileInput) {
        wpFileInput.addEventListener("change", function () {
          var picked = wpFileInput.files && wpFileInput.files[0];
          if (picked) readWallpaperFile(picked);
          wpFileInput.value = "";
        });
      }

      document.body.appendChild(panel);
    }

    ensureTextProgress();
    applySettings();
  }

  // Ust bardaki butonlara tiklama (tek seferlik, body uzerinde delegation)
  document.addEventListener("click", function (event) {
    var btn = event.target.closest ? event.target.closest("[data-bar-cmd]") : null;
    if (!btn) return;
    var cmd = btn.getAttribute("data-bar-cmd");
    var msg = parseCommand(cmd);
    if (msg && (cmd === "help" || cmd === "theme")) return; // panel zaten dogru icerigi gosteriyor
    if (msg && cmd !== "play" && cmd !== "pause" && cmd !== "fullscreen") panelSay(msg);
  });

  // Lyrics kontrol cubugu: native player dugmelerine tikla, seek'i native bara yaz.
  document.addEventListener("click", function (event) {
    var btn = event.target.closest ? event.target.closest("[data-lyrics-control]") : null;
    if (!btn) return;
    var act = btn.getAttribute("data-lyrics-control");
    if (act === "prev") {
      clickFirst(['[data-testid="previous_track_button"]', 'button[aria-label*="previous" i]', 'button[aria-label*="önceki" i]', 'button[aria-label*="onceki" i]']);
    } else if (act === "next") {
      clickFirst(['[data-testid="next_track_button"]', 'button[aria-label*="next" i]', 'button[aria-label*="sonraki" i]']);
    } else if (act === "playpause") {
      // Gercek player dugmesi tek toggle: #page_player [data-testid^="play_button"] (diag ile bulundu).
      clickFirst(['#page_player [data-testid^="play_button"]', '[data-testid^="play_button"]', 'button[aria-label*="Duraklat"]', 'button[aria-label*="pause" i]']);
    }
  });
  document.addEventListener("input", function (event) {
    if (!event.target || event.target.id !== "spotui-lyrics-seek") return;
    var range = document.querySelector('[data-testid="progress_bar"]');
    if (!range) return;
    try {
      var setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      setter.call(range, event.target.value);
    } catch (e) {
      range.value = event.target.value;
    }
    range.dispatchEvent(new Event("input", { bubbles: true }));
    range.dispatchEvent(new Event("change", { bubbles: true }));
  });
  document.addEventListener("pointerdown", function (event) {
    if (event.target && event.target.id === "spotui-lyrics-seek") event.target.dataset.dragging = "1";
  });
  document.addEventListener("pointerup", function (event) {
    if (event.target && event.target.id === "spotui-lyrics-seek") event.target.dataset.dragging = "";
  });

  var ensureScheduled = false;
  function scheduleEnsure() {
    // Hafif throttle: Deezer'in yogun DOM degisimlerinde ana thread'i bogma.
    if (ensureScheduled) return;
    ensureScheduled = true;
    setTimeout(function () {
      ensureScheduled = false;
      ensureChrome();
    }, 250);
  }

  // Deezer sayfa degistirince (SPA) tema silinmesin: sayfayi izle, eksikse tekrar ekle.
  // NOT: Tum agaci (subtree) izlemek Deezer'i kilitleyebiliyor; sadece body'nin
  // dogrudan cocuklarina bakiyoruz (SPA kok degisimi burada gorunur).
  if (window.MutationObserver) {
    var observer = new MutationObserver(function () { scheduleEnsure(); });
    var observeTarget = document.body || document.documentElement;
    observer.observe(observeTarget, { childList: true });
  }

  function boot() {
    if (isShellDocument()) return;
    ensureChrome();
    document.addEventListener("wheel", function () {
      if (findNativeLyricsRoot()) lyricsManualFrozen = true;
    }, { passive: true });
    document.addEventListener("touchstart", function () {
      if (findNativeLyricsRoot()) lyricsManualFrozen = true;
    }, { passive: true });
    document.addEventListener("click", function (event) {
      var lineHit = event.target.closest ? event.target.closest('.player-lyrics-full [role="group"], .player-lyrics-full p') : null;
      if (lineHit) lyricsManualFrozen = false;
    });
    document.addEventListener("keydown", function (event) {
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].indexOf(event.key) >= 0 && findNativeLyricsRoot()) {
        lyricsManualFrozen = true;
      }
    });
    setInterval(function () {
      if (!document.getElementById("spotui-text-progress")) ensureTextProgress();
      else renderTextProgress();
    }, 500);
    // Style/bar silinirse hafif kontrolle geri getir (observer sadece body cocuklarina bakiyor)
    setInterval(function () {
      updateLyricsControls();
      paintLyricsBackground();
      hideQueueRemoveButtons();
      if (!document.getElementById(STYLE_ID) || !document.getElementById("spotui-topbar")) {
        ensureChrome();
      }
    }, 1000);
    var audio = findAudio();
    if (audio) {
      audio.addEventListener("timeupdate", renderTextProgress);
      audio.addEventListener("loadedmetadata", renderTextProgress);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  // Konsoldan / diger kodlardan kullanilabilsin diye:
  window.spotuiDeezer = {
    setWallpaper: setWallpaper,
    readWallpaperFile: readWallpaperFile,
    applyTheme: applyTheme,
    setTheme: applyTheme,
    runCommand: parseCommand,
    parseCommand: parseCommand,
    themes: THEMES,
    wallpapers: WALLPAPERS,
    progressStyles: PROGRESS_STYLES,
    settings: function () { return Object.assign({}, settings); }
  };
  window.tui = parseCommand;
  } catch (pluginError) {
    // Plugin hatasi Deezer'i ASLA kilitlememeli; sadece konsola yaz ve cik.
    try { console.error("[spotui-deezer] plugin hatasi:", pluginError); } catch (e) { /* yut */ }
  }
})();
