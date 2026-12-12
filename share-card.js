/* S.u.G OSAKA share card: measurement / dialogue result -> 1080x1350 image.
   Camera映像は含めない。数値・結果テキストのみ。外部送信なし（端末内生成）。 */
(function () {
  "use strict";
  var BEAR_SRC = "assets/rrr404/001_pinkkuma.webp";
  var METRICS = [
    ["mRightElbow", "右ひじ"], ["mLeftElbow", "左ひじ"],
    ["mRightKnee", "右ひざ"], ["mLeftKnee", "左ひざ"],
    ["mShoulderDiff", "肩の左右差"], ["mPelvisDiff", "骨盤の左右差"]
  ];

  function todayLabel() {
    var d = new Date();
    return d.getFullYear() + "." + ("0" + (d.getMonth() + 1)).slice(-2) + "." + ("0" + d.getDate()).slice(-2);
  }

  function wrapText(ctx, text, maxWidth) {
    var lines = [], cur = "";
    String(text).split("").forEach(function (ch) {
      if (ctx.measureText(cur + ch).width > maxWidth && cur) { lines.push(cur); cur = ch; }
      else cur += ch;
    });
    if (cur) lines.push(cur);
    return lines;
  }

  function loadBear() {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = BEAR_SRC;
    });
  }

  function drawCard(kind, rows) {
    return loadBear().then(function (bear) {
      var W = 1080, H = 1350;
      var cv = document.createElement("canvas");
      cv.width = W; cv.height = H;
      var c = cv.getContext("2d");
      c.fillStyle = "#05060A"; c.fillRect(0, 0, W, H);
      var grad = c.createRadialGradient(W / 2, 330, 60, W / 2, 330, 620);
      grad.addColorStop(0, "rgba(255,15,99,0.34)");
      grad.addColorStop(1, "rgba(255,15,99,0)");
      c.fillStyle = grad; c.fillRect(0, 0, W, H);
      c.strokeStyle = "#FF0F63"; c.lineWidth = 4;
      c.strokeRect(36, 36, W - 72, H - 72);

      c.textAlign = "center";
      c.fillStyle = "#FF0F63";
      c.font = "700 34px 'Hiragino Sans', 'Noto Sans JP', sans-serif";
      c.fillText(kind === "measure" ? "AI HUMAN ANALYSIS" : "CHARACTER TALK", W / 2, 128);
      c.fillStyle = "#FFFFFF";
      c.font = "800 64px 'Hiragino Sans', 'Noto Sans JP', sans-serif";
      c.fillText(kind === "measure" ? "身体測定の結果" : "対話の結果", W / 2, 208);

      if (bear) {
        var bh = 330, bw = bh * (bear.naturalWidth / bear.naturalHeight || 1);
        if (bw > 560) { bw = 560; bh = bw * (bear.naturalHeight / bear.naturalWidth); }
        c.drawImage(bear, (W - bw) / 2, 240, bw, bh);
      }

      var y = 640;
      c.textAlign = "left";
      rows.slice(0, 8).forEach(function (row) {
        c.fillStyle = "rgba(255,255,255,0.06)";
        c.fillRect(110, y - 46, W - 220, 78);
        c.strokeStyle = "rgba(255,15,99,0.45)"; c.lineWidth = 2;
        c.strokeRect(110, y - 46, W - 220, 78);
        c.fillStyle = "#9FB4C8";
        c.font = "600 30px 'Hiragino Sans', 'Noto Sans JP', sans-serif";
        c.fillText(row[0], 140, y + 6);
        c.fillStyle = "#FFFFFF";
        c.font = "800 38px 'Hiragino Sans', 'Noto Sans JP', sans-serif";
        c.textAlign = "right";
        var val = String(row[1]);
        while (c.measureText(val).width > 520 && val.length > 4) val = val.slice(0, -2);
        c.fillText(val, W - 140, y + 8);
        c.textAlign = "left";
        y += 96;
      });

      c.textAlign = "center";
      c.fillStyle = "#DCE6F7";
      c.font = "600 30px 'Hiragino Sans', 'Noto Sans JP', sans-serif";
      c.fillText(todayLabel() + "  /  S.u.G OSAKA", W / 2, H - 168);
      c.fillStyle = "#8A99AD";
      c.font = "500 26px 'Hiragino Sans', 'Noto Sans JP', sans-serif";
      c.fillText("大阪・天満／扇町駅徒歩1分　完全個室パーソナルジム", W / 2, H - 122);
      c.font = "500 23px 'Hiragino Sans', 'Noto Sans JP', sans-serif";
      c.fillText("※参考値です。医学的診断ではありません。", W / 2, H - 80);
      return cv;
    });
  }

  function showPreview(blob) {
    var url = URL.createObjectURL(blob);
    var old = document.getElementById("sugShareOverlay");
    if (old) old.remove();
    var ov = document.createElement("div");
    ov.id = "sugShareOverlay";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-label", "シェアカード");
    ov.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(3,4,8,.94);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:18px;box-sizing:border-box;";
    var img = document.createElement("img");
    img.src = url; img.alt = "測定結果シェアカード";
    img.style.cssText = "max-width:min(92vw,420px);max-height:68dvh;width:auto;height:auto;border:1px solid rgba(255,15,99,.6);";
    var note = document.createElement("p");
    note.textContent = "画像を長押しでも保存できます";
    note.style.cssText = "color:#c9d6e4;font-size:13px;margin:0;";
    var row = document.createElement("div");
    row.style.cssText = "display:flex;gap:10px;flex-wrap:wrap;justify-content:center;";
    function mkBtn(label, primary) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = label;
      b.style.cssText = "min-height:48px;padding:12px 22px;font-size:15px;font-weight:800;cursor:pointer;border-radius:999px;" +
        (primary ? "background:#FF0F63;color:#fff;border:1px solid #FF0F63;"
                 : "background:transparent;color:#fff;border:1px solid rgba(255,255,255,.5);");
      return b;
    }
    var file = new File([blob], "sug-osaka-result.png", { type: "image/png" });
    var canShareFiles = !!(navigator.canShare && navigator.canShare({ files: [file] }));
    var shareBtn = mkBtn(canShareFiles ? "シェアする" : "画像を保存する", true);
    shareBtn.addEventListener("click", function () {
      if (canShareFiles) {
        navigator.share({ files: [file], title: "S.u.G OSAKA 測定結果" }).catch(function () {});
      } else {
        var a = document.createElement("a");
        a.href = url; a.download = "sug-osaka-result.png";
        document.body.appendChild(a); a.click(); a.remove();
      }
    });
    var closeBtn = mkBtn("閉じる", false);
    closeBtn.addEventListener("click", function () { ov.remove(); URL.revokeObjectURL(url); });
    row.appendChild(shareBtn); row.appendChild(closeBtn);
    ov.appendChild(img); ov.appendChild(note); ov.appendChild(row);
    document.body.appendChild(ov);
  }

  function generate(kind, rows) {
    drawCard(kind, rows).then(function (cv) {
      cv.toBlob(function (blob) { if (blob) showPreview(blob); }, "image/png");
    });
  }

  function measureRows() {
    var rows = [];
    METRICS.forEach(function (m) {
      var el = document.getElementById(m[0]);
      var v = el ? el.textContent.trim() : "";
      if (v && v !== "未測定") rows.push([m[1], v]);
    });
    return rows;
  }

  function styleShareBtn(btn) {
    btn.type = "button";
    btn.className = "btn btn-ghost";
    btn.textContent = "結果をシェア";
    btn.style.cssText = "margin-top:12px;width:100%;min-height:48px;";
  }

  function initMeasure() {
    var grid = document.querySelector(".mp-metrics");
    if (!grid || document.getElementById("btnShareMeasure")) return;
    var btn = document.createElement("button");
    btn.id = "btnShareMeasure";
    styleShareBtn(btn);
    btn.disabled = true;
    btn.style.opacity = "0.45";
    grid.parentNode.insertBefore(btn, grid.nextSibling);
    function refresh() {
      var has = measureRows().length > 0;
      btn.disabled = !has;
      btn.style.opacity = has ? "1" : "0.45";
    }
    btn.addEventListener("click", function () {
      var rows = measureRows();
      if (rows.length) generate("measure", rows);
    });
    new MutationObserver(refresh).observe(grid, { childList: true, subtree: true, characterData: true });
    refresh();
  }

  function dialogueRows() {
    var rows = [];
    document.querySelectorAll("#interviewBody .result-row").forEach(function (r) {
      var divs = r.querySelectorAll(":scope > div > div");
      if (divs.length >= 2) rows.push([divs[0].textContent.trim(), divs[1].textContent.trim()]);
    });
    return rows;
  }

  function initDialogue() {
    var body = document.getElementById("interviewBody");
    if (!body) return;
    function refresh() {
      var badge = document.getElementById("interviewStepBadge");
      var done = badge && badge.textContent.trim() === "ANALYSIS COMPLETE";
      var existing = document.getElementById("btnShareDialogue");
      if (!done) { if (existing) existing.remove(); return; }
      if (existing) return;
      var rows = dialogueRows();
      if (!rows.length) return;
      var btn = document.createElement("button");
      btn.id = "btnShareDialogue";
      styleShareBtn(btn);
      btn.addEventListener("click", function () {
        var r = dialogueRows();
        if (r.length) generate("dialogue", r);
      });
      body.appendChild(btn);
    }
    new MutationObserver(refresh).observe(body, { childList: true, subtree: true });
    var badge = document.getElementById("interviewStepBadge");
    if (badge) new MutationObserver(refresh).observe(badge, { childList: true, characterData: true, subtree: true });
    refresh();
  }

  function init() { initMeasure(); initDialogue(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
