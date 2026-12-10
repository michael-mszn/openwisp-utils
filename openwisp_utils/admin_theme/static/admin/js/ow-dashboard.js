(function () {
  "use strict";

  function slugify(str) {
    str = str.replace(/^\s+|\s+$/g, "");
    // Make the string lowercase
    str = str.toLowerCase();
    // Remove invalid chars
    str = str
      .replace(/[^a-z0-9 -]/g, "")
      // Collapse whitespace and replace by -
      .replace(/\s+/g, "-")
      // Collapse dashes
      .replace(/-+/g, "-");
    return str;
  }

  let elementsParam = Object.values(owDashboardCharts),
    container = document.getElementById("plot-container");

  const colorProbe = document.createElement("span");
  colorProbe.hidden = true;
  container.appendChild(colorProbe);
  function cssColor(value) {
    colorProbe.style.color = value;
    return getComputedStyle(colorProbe).color;
  }
  function textColor() {
    return cssColor("var(--ow-chart-text)");
  }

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

  function isDark() {
    return getComputedStyle(document.documentElement).colorScheme === "dark";
  }

  // Normalizes any CSS color (e.g. "red") to the "#rrggbb" form used above
  function toHex(color) {
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.fillStyle = color;
    return ctx.fillStyle;
  }

  function darkColor(color) {
    const name = darkColorNames[toHex(color)];
    return name ? cssColor(`var(--ow-color-${name})`) : color;
  }

  function themeColors(colors) {
    return isDark() ? colors.map(darkColor) : colors;
  }

  // Plotly's default colors, used for charts without configured colors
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

  const layout = {
      height: 410,
      width: 410,
      // Transparent lets the page background blend through in both themes
      paper_bgcolor: "transparent",
      font: { color: textColor() },
      colorway: themeColors(plotlyColorway),
      margin: {
        t: 0,
        b: 0,
      },
      legend: {
        yanchor: "bottom",
        xanchor: "left",
        x: 0,
        y: -0.025,
        bgcolor: "transparent",
        itemclick: false,
      },
      title: {
        yanchor: "auto",
        y: 0.9,
        font: { size: 18 },
      },
    },
    options = {
      displayModeBar: false,
    };

  for (let i = 0; i < elementsParam.length; ++i) {
    layout.title.text = elementsParam[i].name;
    // Remove annotations added from previous chart.
    // Otherwise, empty chart will show annotations from
    // the previous chart.
    delete layout.annotations;
    let data = {
        type: "pie",
        hole: 0.55,
        showlegend: !elementsParam[i].hasOwnProperty("quick_link"),
      },
      element = document.createElement("div"),
      totalValues = 0;

    // Show a graph depicting disabled graph when there is insufficient data
    if (elementsParam[i].query_params.values.length === 0) {
      data.values = [1];
      data.labels = ["Not enough data"];
      data.marker = {
        colors: ["#80808091"],
      };
      data.texttemplate = " ";
      data.showlegend = false;
      data.hovertemplate = "%{label}";
    } else {
      data.values = elementsParam[i].query_params.values;
      data.labels = elementsParam[i].query_params.labels;

      if (data.labels.length > 4) {
        data.showlegend = false;
      }
      data.rotation = 180;
      data.textposition = "inside";
      data.insidetextorientation = "horizontal";

      if (elementsParam[i].colors) {
        element.configuredColors = elementsParam[i].colors;
        data.marker = {
          colors: themeColors(elementsParam[i].colors),
        };
      }
      data.texttemplate = "%{percent}";
      data.targetLink = elementsParam[i].target_link;
      data.filters = elementsParam[i].filters;
      data.filtering = elementsParam[i].filtering;

      // add total to pie chart
      for (var c = 0; c < data.values.length; c++) {
        totalValues += data.values[c];
      }
    }
    layout.annotations = [
      {
        font: {
          size: 20,
          weight: "bold",
        },
        showarrow: false,
        text: `<b>${totalValues}</b>`,
        x: 0.5,
        y: 0.5,
      },
    ];

    // Each chart needs its own copy, Plotly keeps using the layout object when
    // redrawing (e.g. on theme change) and the loop modifies it per chart
    Plotly.newPlot(element, [data], structuredClone(layout), options);

    if (elementsParam[i].query_params.values.length !== 0) {
      element.on("plotly_click", function (data) {
        var path = data.points[0].data.targetLink,
          filters = data.points[0].data.filters,
          filtering = data.points[0].data.filtering,
          i = data.points[0].i;
        if (filtering !== "False") {
          if (filters && typeof filters[i] !== "undefined") {
            path += filters[i];
          } else {
            path += encodeURIComponent(data.points[0].label);
          }
        }
        window.location = path;
      });
    }

    // Add quick link button
    if (elementsParam[i].hasOwnProperty("quick_link")) {
      let quickLinkContainer = document.createElement("div");
      quickLinkContainer.classList.add("quick-link-container");
      let quickLink = document.createElement("a");
      quickLink.href = elementsParam[i].quick_link.url;
      quickLink.innerHTML = elementsParam[i].quick_link.label;
      quickLink.title =
        elementsParam[i].quick_link.title || elementsParam[i].quick_link.label;
      quickLink.classList.add("button", "quick-link");
      // Add custom css classes
      if (elementsParam[i].quick_link.custom_css_classes) {
        for (
          let j = 0;
          j < elementsParam[i].quick_link.custom_css_classes.length;
          ++j
        ) {
          quickLink.classList.add(elementsParam[i].quick_link.custom_css_classes[j]);
        }
      }
      quickLinkContainer.appendChild(quickLink);
      element.appendChild(quickLinkContainer);
    }
    element.classList.add(slugify(elementsParam[i].name));
    container.appendChild(element);
  }

  // Update the drawn charts when the theme changes without a page reload
  function updateTheme() {
    const color = textColor();
    container.querySelectorAll(".js-plotly-plot").forEach(function (chart) {
      Plotly.relayout(chart, {
        "font.color": color,
        colorway: themeColors(plotlyColorway),
      });
      if (chart.configuredColors) {
        Plotly.restyle(chart, {
          "marker.colors": [themeColors(chart.configuredColors)],
        });
      }
    });
  }
  new MutationObserver(updateTheme).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", updateTheme);
})();
