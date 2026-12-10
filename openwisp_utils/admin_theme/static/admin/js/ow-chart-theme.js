"use strict";
/*
 * Makes Plotly charts follow the light/dark theme of the admin. Call
 * owChartTheme.register(element) after Plotly.newPlot(element, ...). The
 * chart gets a transparent background and the theme's text and grid colors,
 * its colors are replaced by dark mode colors in dark mode, and it is
 * updated without a reload when the theme changes.
 */
const owChartTheme = (function () {
  // Hand-picked dark mode replacements for chart colors: listed colors use
  // the --ow-color-<name> color from openwisp.css, others are kept as they
  // are. Chart colors are configured for light mode and often carry a
  // meaning (e.g. red for problems), so they are chosen, not computed.
  const darkColorNames = {
    "#ff0000": "dark-red",
    "#d62728": "dark-red",
    "#a72d1d": "dark-red",
    "#df5d43": "dark-red",
    "#ffa500": "dark-orange",
    "#ff7f0e": "dark-orange",
    "#ffb442": "dark-orange",
    "#ffff00": "dark-yellow",
    "#bcbd22": "dark-yellow",
    "#00ff00": "dark-green",
    "#2ca02c": "dark-green",
    "#498b26": "dark-green",
    "#267126": "dark-green",
    "#008080": "dark-teal",
    "#17becf": "dark-teal",
    "#1f77b4": "dark-blue",
    "#9467bd": "dark-violet",
    "#800080": "dark-violet",
    "#e377c2": "dark-pink",
    "#ff00ff": "dark-pink",
    // Plotly's brown is changed to white for better contrast in dark mode
    "#8c564b": "white",
    // Plotly's grey is changed to light grey for better contrast in dark mode
    "#7f7f7f": "fg-medium",
  };

  // Plotly's default colors, used for traces without configured colors
  const plotlyColorway = [
    "#1f77b4",
    "#ff7f0e",
    "#2ca02c",
    "#d62728",
    "#9467bd",
    "#8c564b",
    "#e377c2",
    "#7f7f7f",
    "#bcbd22",
    "#17becf",
  ];

  const charts = [];
  let colorProbe = null;

  function cssColor(value) {
    if (colorProbe === null) {
      colorProbe = document.createElement("span");
      colorProbe.hidden = true;
      document.body.appendChild(colorProbe);
    }
    colorProbe.style.color = value;
    return getComputedStyle(colorProbe).color;
  }

  function isDark() {
    return getComputedStyle(document.documentElement).colorScheme === "dark";
  }

  // Normalizes any CSS color (e.g. "red") to the "#rrggbb" form used above
  function toHex(color) {
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.fillStyle = color;
    return ctx.fillStyle;
  }

  function themeColor(color) {
    if (typeof color !== "string" || !isDark()) {
      return color;
    }
    const name = darkColorNames[toHex(color)];
    return name ? cssColor(`var(--ow-color-${name})`) : color;
  }

  function themeColors(colors) {
    return Array.isArray(colors) ? colors.map(themeColor) : themeColor(colors);
  }

  function layoutUpdate() {
    const grid = cssColor("var(--ow-chart-grid)");
    const line = cssColor("var(--ow-chart-line)");
    return {
      paper_bgcolor: "rgba(0, 0, 0, 0)",
      plot_bgcolor: "rgba(0, 0, 0, 0)",
      "font.color": cssColor("var(--ow-chart-text)"),
      "modebar.bgcolor": "rgba(0, 0, 0, 0)",
      "xaxis.gridcolor": grid,
      "yaxis.gridcolor": grid,
      "xaxis.zerolinecolor": line,
      "yaxis.zerolinecolor": line,
      "xaxis.linecolor": line,
      "yaxis.linecolor": line,
      colorway: themeColors(plotlyColorway),
    };
  }

  function apply(chart) {
    Plotly.relayout(chart.element, layoutUpdate());
    chart.colors.forEach(function (colors, index) {
      const update = {};
      if (colors.pie !== undefined) {
        update["marker.colors"] = [themeColors(colors.pie)];
      }
      if (colors.trace !== undefined) {
        update["marker.color"] = [themeColors(colors.trace)];
      }
      if (Object.keys(update).length) {
        Plotly.restyle(chart.element, update, [index]);
      }
    });
  }

  function register(element) {
    // Keeps the configured (light mode) colors of each trace, so they can
    // be mapped again whenever the theme changes
    const colors = element.data.map(function (trace) {
      const marker = trace.marker || {};
      return { pie: marker.colors, trace: marker.color };
    });
    const chart = { element: element, colors: colors };
    charts.push(chart);
    apply(chart);
  }

  function addNewDarkColors(colors) {
    Object.entries(colors).forEach(function ([color, name]) {
      darkColorNames[toHex(color)] = name;
    });
    charts.forEach(apply);
  }

  function updateAll() {
    charts.forEach(apply);
  }

  new MutationObserver(updateAll).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", updateAll);

  return { register: register, addNewDarkColors: addNewDarkColors };
})();
