// Has to be in the head tag, otherwise a flicker effect will occur.

// Resolve OS color-scheme preference to "dark" or "light".
let determineSystemTheme = () => {
  const userPref = window.matchMedia;
  if (userPref && userPref("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }
  return "light";
};

// Direct two-state toggle between light and dark modes (no intermediate system state).
let toggleThemeSetting = () => {
  let currentTheme = determineComputedTheme();
  setThemeSetting(currentTheme === "dark" ? "light" : "dark");
};

// Update toggle button tooltip and accessible label to reflect the next action.
let updateToggleButton = (theme) => {
  const modeToggle = document.getElementById("light-toggle");
  if (!modeToggle) return;
  const label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
  modeToggle.setAttribute("title", label);
  modeToggle.setAttribute("aria-label", label);
};

// Persist explicit theme choice and apply it.
// If "system" is passed (e.g., from command palette), resolve it to "dark" or "light".
let setThemeSetting = (themeSetting) => {
  let resolved = themeSetting === "dark" || themeSetting === "light" ? themeSetting : determineSystemTheme();
  localStorage.setItem("theme", resolved);

  document.documentElement.setAttribute("data-theme-setting", resolved);

  applyTheme(resolved);
};

// Apply the computed dark or light theme to the website.
let applyTheme = (explicitTheme) => {
  let theme = explicitTheme || determineComputedTheme();

  transTheme();
  setHighlight(theme);
  setGiscusTheme(theme);
  setSearchTheme(theme);
  updateCalendarUrl();

  // if mermaid is not defined, do nothing
  if (typeof mermaid !== "undefined") {
    setMermaidTheme(theme);
  }

  // if diff2html is not defined, do nothing
  if (typeof Diff2HtmlUI !== "undefined") {
    setDiff2htmlTheme(theme);
  }

  // if echarts is not defined, do nothing
  if (typeof echarts !== "undefined") {
    setEchartsTheme(theme);
  }

  // if Plotly is not defined, do nothing
  if (typeof Plotly !== "undefined") {
    setPlotlyTheme(theme);
  }

  // if vegaEmbed is not defined, do nothing
  if (typeof vegaEmbed !== "undefined") {
    setVegaLiteTheme(theme);
  }

  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.setAttribute("data-theme-setting", theme);
  updateToggleButton(theme);

  // Add class to tables.
  let tables = document.getElementsByTagName("table");
  for (let i = 0; i < tables.length; i++) {
    if (theme === "dark") {
      tables[i].classList.add("table-dark");
    } else {
      tables[i].classList.remove("table-dark");
    }
  }

  // Set jupyter notebooks themes.
  let jupyterNotebooks = document.getElementsByClassName("jupyter-notebook-iframe-container");
  for (let i = 0; i < jupyterNotebooks.length; i++) {
    let bodyElement = jupyterNotebooks[i].getElementsByTagName("iframe")[0].contentWindow.document.body;
    if (theme === "dark") {
      bodyElement.setAttribute("data-jp-theme-light", "false");
      bodyElement.setAttribute("data-jp-theme-name", "JupyterLab Dark");
    } else {
      bodyElement.setAttribute("data-jp-theme-light", "true");
      bodyElement.setAttribute("data-jp-theme-name", "JupyterLab Light");
    }
  }

  // Updates the background of medium-zoom overlay.
  if (typeof medium_zoom !== "undefined") {
    medium_zoom.update({
      background: getComputedStyle(document.documentElement).getPropertyValue("--global-bg-color") + "ee",
    });
  }
};

let setHighlight = (theme) => {
  const lightEl = document.getElementById("highlight_theme_light");
  const darkEl = document.getElementById("highlight_theme_dark");
  if (!lightEl || !darkEl) return;

  if (theme === "dark") {
    lightEl.media = "none";
    darkEl.media = "";
  } else {
    darkEl.media = "none";
    lightEl.media = "";
  }
};

let setGiscusTheme = (theme) => {
  function sendMessage(message) {
    const iframe = document.querySelector("iframe.giscus-frame");
    if (!iframe) return;
    iframe.contentWindow.postMessage({ giscus: message }, "https://giscus.app");
  }

  sendMessage({
    setConfig: {
      theme: theme,
    },
  });
};

let addMermaidZoom = (records, observer) => {
  var svgs = d3.selectAll(".mermaid svg");
  svgs.each(function () {
    var svg = d3.select(this);
    svg.html("<g>" + svg.html() + "</g>");
    var inner = svg.select("g");
    var zoom = d3.zoom().on("zoom", function (event) {
      inner.attr("transform", event.transform);
    });
    svg.call(zoom);
  });
  observer.disconnect();
};

let setMermaidTheme = (theme) => {
  if (theme === "light") {
    theme = "default";
  }

  document.querySelectorAll(".mermaid").forEach((elem) => {
    let svgCode = elem.previousSibling.childNodes[0].innerHTML;
    elem.removeAttribute("data-processed");
    elem.innerHTML = svgCode;
  });

  mermaid.initialize({ theme: theme });
  window.mermaid.init(undefined, document.querySelectorAll(".mermaid"));

  const observable = document.querySelector(".mermaid svg");
  if (observable !== null) {
    var observer = new MutationObserver(addMermaidZoom);
    const observerOptions = { childList: true };
    observer.observe(observable, observerOptions);
  }
};

let setDiff2htmlTheme = (theme) => {
  document.querySelectorAll(".diff2html").forEach((elem) => {
    let textData = elem.previousSibling.childNodes[0].innerHTML;
    elem.innerHTML = "";
    const configuration = { colorScheme: theme, drawFileList: true, highlight: true, matching: "lines" };
    const diff2htmlUi = new Diff2HtmlUI(elem, textData, configuration);
    diff2htmlUi.draw();
  });
};

let setEchartsTheme = (theme) => {
  document.querySelectorAll(".echarts").forEach((elem) => {
    let jsonData = elem.previousSibling.childNodes[0].innerHTML;
    echarts.dispose(elem);

    if (theme === "dark") {
      var chart = echarts.init(elem, "dark-fresh-cut");
    } else {
      var chart = echarts.init(elem);
    }

    chart.setOption(JSON.parse(jsonData));
  });
};

let setPlotlyTheme = (theme) => {
  document.querySelectorAll(".plotly").forEach((elem) => {
    let jsonData = JSON.parse(elem.previousSibling.childNodes[0].innerHTML);
    if (theme === "dark") {
      let darkLayout = { paper_bgcolor: "#181f18", plot_bgcolor: "#181f18", font: { color: "#e6ece6" } };
      jsonData.layout = { ...darkLayout, ...(jsonData.layout || {}) };
    }
    Plotly.relayout(elem, jsonData.layout || {});
  });
};

let setVegaLiteTheme = (theme) => {
  document.querySelectorAll(".vega-lite").forEach((elem) => {
    let jsonData = elem.previousSibling.childNodes[0].innerHTML;
    elem.innerHTML = "";
    if (theme === "dark") {
      vegaEmbed(elem, JSON.parse(jsonData), { theme: "dark" });
    } else {
      vegaEmbed(elem, JSON.parse(jsonData));
    }
  });
};

let setSearchTheme = (theme) => {
  const ninjaKeys = document.querySelector("ninja-keys");
  if (!ninjaKeys) return;

  if (theme === "dark") {
    ninjaKeys.classList.add("dark");
  } else {
    ninjaKeys.classList.remove("dark");
  }
};

const THEME_TRANSITION_MS = 240;
const THEME_TRANSITION_CLEANUP_MS = THEME_TRANSITION_MS + 120;

let transTheme = () => {
  document.documentElement.classList.add("transition");
  window.setTimeout(() => {
    document.documentElement.classList.remove("transition");
  }, THEME_TRANSITION_CLEANUP_MS);
};

// Always returns "light" or "dark". Migrates any legacy "system" value cleanly.
let determineThemeSetting = () => {
  let themeSetting = localStorage.getItem("theme");
  if (themeSetting === "dark" || themeSetting === "light") {
    return themeSetting;
  }
  return determineSystemTheme();
};

let determineComputedTheme = () => {
  return determineThemeSetting();
};

let initTheme = () => {
  let initialTheme = determineThemeSetting();
  applyTheme(initialTheme);

  document.addEventListener("DOMContentLoaded", function () {
    const modeToggle = document.getElementById("light-toggle");
    updateToggleButton(determineComputedTheme());

    if (modeToggle) {
      modeToggle.addEventListener("click", function () {
        toggleThemeSetting();
      });
    }
  });

  if (window.matchMedia) {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", ({ matches }) => {
      const stored = localStorage.getItem("theme");
      if (stored !== "dark" && stored !== "light") {
        applyTheme(matches ? "dark" : "light");
      }
    });
  }
};

let getCalendarBgColor = () => {
  let theme = determineComputedTheme();
  return theme === "dark" ? "181f18" : "f8f9f8";
};

let getCalendarUrl = (calendarId, timezone = "UTC") => {
  const baseUrl = "https://calendar.google.com/calendar/embed";
  const params = new URLSearchParams({
    src: calendarId,
    ctz: timezone,
    mode: "WEEK",
    showTitle: "0",
    showPrint: "0",
    showCalendars: "0",
    showTabs: "0",
    bgcolor: getCalendarBgColor(),
  });
  return `${baseUrl}?${params.toString()}`;
};

let updateCalendarUrl = () => {
  const iframe = document.getElementById("calendar-iframe");
  if (iframe && iframe.dataset.calendarId) {
    iframe.src = getCalendarUrl(iframe.dataset.calendarId, iframe.dataset.timezone || "UTC");
  }
};
