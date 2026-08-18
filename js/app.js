(function () {
  "use strict";

  var state = {
    type: "url",
    ecLevel: "M",
    ecLevelBeforeLogo: "M",
    logoImage: null
  };

  var canvas = document.getElementById("qr-canvas");
  var ctx = canvas.getContext("2d");
  var capacityHint = document.getElementById("capacity-hint");
  var ecSelect = document.getElementById("input-ec");
  var ecHint = document.getElementById("ec-hint");
  var logoInput = document.getElementById("input-logo");
  var removeLogoBtn = document.getElementById("remove-logo");
  var marginInput = document.getElementById("input-margin");
  var marginValue = document.getElementById("margin-value");

  var EC_HELP = {
    L: "Lowest error correction — the simplest, least dense pattern. Best when you need to print very small and the surface will stay clean.",
    M: "Balanced default — good recovery without adding much density.",
    Q: "Sturdier recovery for codes that may pick up dirt, glare, or minor damage.",
    H: "Highest error correction — densest pattern, but keeps scanning even with a logo covering part of the code or with real wear."
  };

  // ---------- Payload builders ----------

  function escapeWifi(value) {
    return String(value).replace(/([\\;,:"])/g, "\\$1");
  }

  function val(id) {
    var el = document.getElementById(id);
    return el ? el.value.trim() : "";
  }

  function buildPayload(type) {
    switch (type) {
      case "url": {
        var url = val("input-url");
        if (!url) return "";
        if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(url)) {
          url = "https://" + url;
        }
        return url;
      }
      case "text":
        return val("input-text");
      case "email": {
        var to = val("input-email-to");
        if (!to) return "";
        var params = [];
        var subject = val("input-email-subject");
        var body = val("input-email-body");
        if (subject) params.push("subject=" + encodeURIComponent(subject));
        if (body) params.push("body=" + encodeURIComponent(body));
        return "mailto:" + to + (params.length ? "?" + params.join("&") : "");
      }
      case "phone": {
        var phone = val("input-phone");
        if (!phone) return "";
        return "tel:" + phone.replace(/\s+/g, "");
      }
      case "sms": {
        var number = val("input-sms-number");
        if (!number) return "";
        var message = val("input-sms-message");
        return "SMSTO:" + number.replace(/\s+/g, "") + (message ? ":" + message : "");
      }
      case "wifi": {
        var ssid = val("input-wifi-ssid");
        if (!ssid) return "";
        var password = val("input-wifi-password");
        var security = val("input-wifi-security");
        var hidden = document.getElementById("input-wifi-hidden").checked;
        var pass = security === "nopass" ? "" : "P:" + escapeWifi(password) + ";";
        return "WIFI:T:" + security + ";S:" + escapeWifi(ssid) + ";" + pass + "H:" + (hidden ? "true" : "false") + ";;";
      }
      case "vcard": {
        var name = val("input-vcard-name");
        if (!name) return "";
        var org = val("input-vcard-org");
        var vphone = val("input-vcard-phone");
        var vemail = val("input-vcard-email");
        var vurl = val("input-vcard-url");
        var lines = ["BEGIN:VCARD", "VERSION:3.0", "N:;" + name + ";;;", "FN:" + name];
        if (org) lines.push("ORG:" + org);
        if (vphone) lines.push("TEL:" + vphone);
        if (vemail) lines.push("EMAIL:" + vemail);
        if (vurl) lines.push("URL:" + vurl);
        lines.push("END:VCARD");
        return lines.join("\n");
      }
      default:
        return "";
    }
  }

  // ---------- QR generation ----------

  function generateQr(payload, ecLevel) {
    var qr = qrcode(0, ecLevel);
    qr.addData(payload);
    qr.make();
    return qr;
  }

  // ---------- Rendering ----------

  function drawModule(context, x, y, size, style) {
    if (style === "dots") {
      context.beginPath();
      context.arc(x + size / 2, y + size / 2, size / 2 * 0.88, 0, Math.PI * 2);
      context.fill();
    } else if (style === "rounded") {
      var r = size * 0.3;
      context.beginPath();
      context.moveTo(x + r, y);
      context.arcTo(x + size, y, x + size, y + size, r);
      context.arcTo(x + size, y + size, x, y + size, r);
      context.arcTo(x, y + size, x, y, r);
      context.arcTo(x, y, x + size, y, r);
      context.closePath();
      context.fill();
    } else {
      context.fillRect(x, y, size, size);
    }
  }

  function renderToCanvas(qr, options) {
    var moduleCount = qr.getModuleCount();
    var margin = options.margin;
    var totalModules = moduleCount + margin * 2;
    var pixelSize = options.pixelSize;
    var cellSize = pixelSize / totalModules;

    canvas.width = pixelSize;
    canvas.height = pixelSize;

    ctx.fillStyle = options.bgColor;
    ctx.fillRect(0, 0, pixelSize, pixelSize);

    ctx.fillStyle = options.fgColor;
    for (var row = 0; row < moduleCount; row++) {
      for (var col = 0; col < moduleCount; col++) {
        if (qr.isDark(row, col)) {
          var x = (col + margin) * cellSize;
          var y = (row + margin) * cellSize;
          drawModule(ctx, x, y, cellSize, options.style);
        }
      }
    }

    if (options.logoImage) {
      var logoFraction = 0.22;
      var logoSize = pixelSize * logoFraction;
      var logoX = (pixelSize - logoSize) / 2;
      var logoY = (pixelSize - logoSize) / 2;
      var pad = logoSize * 0.14;

      ctx.fillStyle = options.bgColor;
      roundRect(ctx, logoX - pad, logoY - pad, logoSize + pad * 2, logoSize + pad * 2, logoSize * 0.18);
      ctx.fill();

      ctx.drawImage(options.logoImage, logoX, logoY, logoSize, logoSize);
    }
  }

  function roundRect(context, x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function buildSvg(qr, options) {
    var moduleCount = qr.getModuleCount();
    var margin = options.margin;
    var totalModules = moduleCount + margin * 2;
    var pixelSize = options.pixelSize;
    var cellSize = pixelSize / totalModules;

    var parts = [];
    parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + pixelSize + '" height="' + pixelSize + '" viewBox="0 0 ' + pixelSize + ' ' + pixelSize + '">');
    parts.push('<rect width="100%" height="100%" fill="' + options.bgColor + '"/>');
    parts.push('<g fill="' + options.fgColor + '">');

    for (var row = 0; row < moduleCount; row++) {
      for (var col = 0; col < moduleCount; col++) {
        if (qr.isDark(row, col)) {
          var x = (col + margin) * cellSize;
          var y = (row + margin) * cellSize;
          if (options.style === "dots") {
            var cx = x + cellSize / 2;
            var cy = y + cellSize / 2;
            var rad = (cellSize / 2) * 0.88;
            parts.push('<circle cx="' + cx.toFixed(2) + '" cy="' + cy.toFixed(2) + '" r="' + rad.toFixed(2) + '"/>');
          } else if (options.style === "rounded") {
            var rr = (cellSize * 0.3).toFixed(2);
            parts.push('<rect x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '" width="' + cellSize.toFixed(2) + '" height="' + cellSize.toFixed(2) + '" rx="' + rr + '" ry="' + rr + '"/>');
          } else {
            parts.push('<rect x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '" width="' + cellSize.toFixed(2) + '" height="' + cellSize.toFixed(2) + '"/>');
          }
        }
      }
    }
    parts.push('</g>');

    if (options.logoDataUrl) {
      var logoFraction = 0.22;
      var logoSize = pixelSize * logoFraction;
      var logoX = (pixelSize - logoSize) / 2;
      var logoY = (pixelSize - logoSize) / 2;
      var pad = logoSize * 0.14;
      var boxR = (logoSize * 0.18).toFixed(2);
      parts.push('<rect x="' + (logoX - pad).toFixed(2) + '" y="' + (logoY - pad).toFixed(2) + '" width="' + (logoSize + pad * 2).toFixed(2) + '" height="' + (logoSize + pad * 2).toFixed(2) + '" rx="' + boxR + '" ry="' + boxR + '" fill="' + options.bgColor + '"/>');
      parts.push('<image x="' + logoX.toFixed(2) + '" y="' + logoY.toFixed(2) + '" width="' + logoSize.toFixed(2) + '" height="' + logoSize.toFixed(2) + '" href="' + options.logoDataUrl + '"/>');
    }

    parts.push('</svg>');
    return parts.join("");
  }

  // ---------- Options / options gathering ----------

  function currentOptions() {
    return {
      fgColor: document.getElementById("input-fg-color").value,
      bgColor: document.getElementById("input-bg-color").value,
      style: document.getElementById("input-style").value,
      margin: parseInt(marginInput.value, 10),
      pixelSize: parseInt(document.getElementById("input-size").value, 10),
      logoImage: state.logoImage,
      logoDataUrl: state.logoImage ? state.logoImage.src : null
    };
  }

  var lastQr = null;
  var lastOptions = null;

  function refresh() {
    var payload = buildPayload(state.type);
    marginValue.textContent = marginInput.value + " module" + (marginInput.value === "1" ? "" : "s");

    if (!payload) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      capacityHint.textContent = "Enter details to generate a QR code.";
      lastQr = null;
      return;
    }

    try {
      var qr = generateQr(payload, state.ecLevel);
      var options = currentOptions();
      renderToCanvas(qr, options);
      lastQr = qr;
      lastOptions = options;
      var modules = qr.getModuleCount();
      capacityHint.textContent = modules + " × " + modules + " modules";
    } catch (err) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      capacityHint.textContent = "That content is too long to encode. Try shortening it or lowering error correction.";
      lastQr = null;
    }
  }

  // ---------- Event wiring ----------

  var tabs = document.querySelectorAll(".type-tab");
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      tabs.forEach(function (t) {
        t.classList.remove("is-active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("is-active");
      tab.setAttribute("aria-selected", "true");

      document.querySelectorAll(".type-panel").forEach(function (panel) {
        panel.classList.toggle("is-active", panel.dataset.panel === tab.dataset.type);
      });

      state.type = tab.dataset.type;
      refresh();
    });
  });

  document.getElementById("generator").addEventListener("input", function (e) {
    if (e.target.closest(".type-panel")) refresh();
  });
  document.getElementById("generator").addEventListener("change", function (e) {
    if (e.target.closest(".type-panel")) refresh();
  });

  ["input-fg-color", "input-bg-color", "input-style", "input-margin", "input-size"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", refresh);
  });

  ecSelect.addEventListener("change", function () {
    state.ecLevel = ecSelect.value;
    state.ecLevelBeforeLogo = ecSelect.value;
    ecHint.textContent = EC_HELP[state.ecLevel];
    refresh();
  });

  logoInput.addEventListener("change", function () {
    var file = logoInput.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (e) {
      var img = new Image();
      img.onload = function () {
        state.logoImage = img;
        state.ecLevelBeforeLogo = ecSelect.value === "H" ? state.ecLevelBeforeLogo : ecSelect.value;
        ecSelect.value = "H";
        ecSelect.disabled = true;
        state.ecLevel = "H";
        ecHint.textContent = EC_HELP.H + " (locked while a logo is set)";
        removeLogoBtn.hidden = false;
        refresh();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });

  removeLogoBtn.addEventListener("click", function () {
    state.logoImage = null;
    logoInput.value = "";
    removeLogoBtn.hidden = true;
    ecSelect.disabled = false;
    ecSelect.value = state.ecLevelBeforeLogo;
    state.ecLevel = state.ecLevelBeforeLogo;
    ecHint.textContent = EC_HELP[state.ecLevel];
    refresh();
  });

  document.getElementById("download-png").addEventListener("click", function () {
    if (!lastQr) return;
    canvas.toBlob(function (blob) {
      var url = URL.createObjectURL(blob);
      triggerDownload(url, "luther-qr-code.png");
      URL.revokeObjectURL(url);
    }, "image/png");
  });

  document.getElementById("download-svg").addEventListener("click", function () {
    if (!lastQr) return;
    var svg = buildSvg(lastQr, lastOptions);
    var blob = new Blob([svg], { type: "image/svg+xml" });
    var url = URL.createObjectURL(blob);
    triggerDownload(url, "luther-qr-code.svg");
    URL.revokeObjectURL(url);
  });

  function triggerDownload(url, filename) {
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  // ---------- Init ----------

  document.getElementById("input-url").value = "https://example.com";
  ecHint.textContent = EC_HELP.M;
  refresh();
})();
