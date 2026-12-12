/* S.u.G OSAKA CODE解放ガチャ + シェアカード。
   測定/対話の結果タイプでCODEキャラが解放される（完全ランダムではない）。
   カメラ映像は含めない。コレクションはlocalStorage端末内保存のみ。外部送信なし。 */
(function () {
  "use strict";
  var LS_KEY = "sugCodeCollectionV1";
  var CHARS = {
    "000": { code: "000", name: "BABY CODE 000", img: "assets/rrr404/000_babykuma.webp",
      title: "伸びしろの塊",
      line: "左右差、なかなか自由やな。でも伸びしろは一番デカい。ここから整えたら化けるで。" },
    "001": { code: "001", name: "CODE 001 ピンク熊", img: "assets/rrr404/001_pinkkuma.webp",
      title: "左右対称の達人",
      line: "お、左右ほぼ揃ってるやん。日頃の積み重ねが出てる。この調子でいこ。" },
    "022": { code: "022", name: "CODE 022", img: "assets/rrr404/022_oto.webp",
      title: "整いかけの職人",
      line: "あと少しで揃うとこまで来てる。身体の声、聞こえ始めてる証拠やで。" },
    "404": { code: "404", name: "CODE 404 UNIT", img: "assets/rrr404/404_unit.webp",
      title: "個性派バランス",
      line: "404: CONFORMITY NOT FOUND. 型にハマらんバランスやな。その個性、武器にしよ。" },
    "666": { code: "666", name: "CODE 666 ピンクマン", img: "assets/rrr404/666_pinkman.webp",
      title: "覚醒のピンクマン",
      line: "左右差ほぼゼロ、関節も対称。覚醒してるやん。自信持ってええで。" }
  };
  var ORDER = ["000", "001", "022", "404", "666"];
  var METRICS = [
    ["mRightElbow", "右ひじ"], ["mLeftElbow", "左ひじ"],
    ["mRightKnee", "右ひざ"], ["mLeftKnee", "左ひざ"],
    ["mShoulderDiff", "肩の左右差"], ["mPelvisDiff", "骨盤の左右差"]
  ];

  function loadCollection() {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || "{}") || {}; }
    catch (e) { return {}; }
  }
  function saveCollection(c) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(c)); } catch (e) {}
  }
  function unlock(code) {
    var c = loadCollection();
    var isNew = !c[code];
    c[code] = c[code] || { count: 0, firstAt: new Date().toISOString() };
    c[code].count += 1;
    saveCollection(c);
    return isNew;
  }

  function num(id) {
    var el = document.getElementById(id);
    if (!el) return null;
    var v = parseFloat(el.textContent);
    return isNaN(v) ? null : v;
  }
  function measureRows() {
    var rows = [];
    METRICS.forEach(function (m) {
      var el = document.getElementById(m[0]);
      var v = el ? el.textContent.trim() : "";
      if (v && v !== "未測定" && v !== "検出失敗") rows.push([m[1], v]);
    });
    return rows;
  }
  /* 解放ロジック: 肩・骨盤の傾き絶対値の最大値で判定。関節左右差は666条件。 */
  function judgeMeasure() {
    var s = num("mShoulderDiff"), p = num("mPelvisDiff");
    if (s === null && p === null) return null;
    var maxDiff = Math.max(Math.abs(s || 0), Math.abs(p || 0));
    var re = num("mRightElbow"), le = num("mLeftElbow"),
        rk = num("mRightKnee"), lk = num("mLeftKnee");
    var jointAsym = null;
    if (re !== null && le !== null && rk !== null && lk !== null)
      jointAsym = Math.max(Math.abs(re - le), Math.abs(rk - lk));
    if (maxDiff <= 0.7 && jointAsym !== null && jointAsym <= 5) return "666";
    if (maxDiff <= 1.0) return "001";
    if (maxDiff <= 2.5) return "022";
    if (maxDiff < 4.0) return "404";
    return "000";
  }
  function dialogueRows() {
    var rows = [];
    document.querySelectorAll("#interviewBody .result-row").forEach(function (r) {
      var divs = r.querySelectorAll(":scope > div > div");
      if (divs.length >= 2) rows.push([divs[0].textContent.trim(), divs[1].textContent.trim()]);
    });
    return rows;
  }
  /* 対話結果テキストのハッシュで決定的に022/404 */
  function judgeDialogue(rows) {
    var t = rows.map(function (r) { return r.join(""); }).join("");
    var h = 0;
    for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0;
    return h % 2 === 0 ? "022" : "404";
  }

  function todayLabel() {
    var d = new Date();
    return d.getFullYear() + "." + ("0" + (d.getMonth() + 1)).slice(-2) + "." + ("0" + d.getDate()).slice(-2);
  }
  function loadImg(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }
  function wrap(ctx, text, maxW) {
    var lines = [], cur = "";
    String(text).split("").forEach(function (ch) {
      if (ctx.measureText(cur + ch).width > maxW && cur) { lines.push(cur); cur = ch; }
      else cur += ch;
    });
    if (cur) lines.push(cur);
    return lines;
  }

  /* 攻めたシェアカード: 主役=解放キャラ+称号+熊の一言、数値は小さく下部 */
  function drawCard(ch, rows) {
    return loadImg(ch.img).then(function (img) {
      var W = 1080, H = 1350;
      var cv = document.createElement("canvas");
      cv.width = W; cv.height = H;
      var c = cv.getContext("2d");
      c.fillStyle = "#05060A"; c.fillRect(0, 0, W, H);
      var g = c.createRadialGradient(W / 2, 470, 60, W / 2, 470, 680);
      g.addColorStop(0, "rgba(255,15,99,0.42)");
      g.addColorStop(1, "rgba(255,15,99,0)");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.strokeStyle = "#FF0F63"; c.lineWidth = 5;
      c.strokeRect(34, 34, W - 68, H - 68);
      c.textAlign = "center";
      c.fillStyle = "#FF0F63";
      c.font = "800 40px 'Hiragino Sans','Noto Sans JP',sans-serif";
      c.fillText("CODE UNLOCKED", W / 2, 122);
      c.fillStyle = "#FFFFFF";
      c.font = "900 92px 'Hiragino Sans','Noto Sans JP',sans-serif";
      c.fillText("CODE " + ch.code, W / 2, 222);
      if (img) {
        var bh = 470, bw = bh * (img.naturalWidth / img.naturalHeight || 1);
        if (bw > 640) { bw = 640; bh = bw * (img.naturalHeight / img.naturalWidth); }
        c.drawImage(img, (W - bw) / 2, 255, bw, bh);
      }
      c.fillStyle = "#FFD1E3";
      c.font = "700 34px 'Hiragino Sans','Noto Sans JP',sans-serif";
      c.fillText(ch.name, W / 2, 778);
      c.fillStyle = "#FFFFFF";
      c.font = "900 76px 'Hiragino Sans','Noto Sans JP',sans-serif";
      c.fillText("「" + ch.title + "」", W / 2, 866);
      c.fillStyle = "#DCE6F7";
      c.font = "600 33px 'Hiragino Sans','Noto Sans JP',sans-serif";
      var lines = wrap(c, ch.line, 880).slice(0, 3);
      lines.forEach(function (ln, i) { c.fillText(ln, W / 2, 932 + i * 46); });
      var y = 932 + lines.length * 46 + 26;
      c.fillStyle = "#8A99AD";
      c.font = "500 26px 'Hiragino Sans','Noto Sans JP',sans-serif";
      var small = rows.slice(0, 6).map(function (r) { return r[0] + " " + r[1]; }).join("　");
      wrap(c, small, 900).slice(0, 2).forEach(function (ln) { c.fillText(ln, W / 2, y); y += 38; });
      c.fillStyle = "#DCE6F7";
      c.font = "600 29px 'Hiragino Sans','Noto Sans JP',sans-serif";
      c.fillText(todayLabel() + "  /  S.u.G OSAKA　扇町駅徒歩1分", W / 2, H - 104);
      c.fillStyle = "#8A99AD";
      c.font = "500 23px 'Hiragino Sans','Noto Sans JP',sans-serif";
      c.fillText("※参考値です。医学的診断ではありません。", W / 2, H - 62);
      return cv;
    });
  }

  function mkBtn(label, primary) {
    var b = document.createElement("button");
    b.type = "button"; b.textContent = label;
    b.style.cssText = "min-height:48px;padding:12px 22px;font-size:15px;font-weight:800;cursor:pointer;border-radius:999px;" +
      (primary ? "background:#FF0F63;color:#fff;border:1px solid #FF0F63;"
               : "background:transparent;color:#fff;border:1px solid rgba(255,255,255,.5);");
    return b;
  }
  function showSharePreview(blob, ch) {
    var url = URL.createObjectURL(blob);
    var old = document.getElementById("sugShareOverlay");
    if (old) old.remove();
    var ov = document.createElement("div");
    ov.id = "sugShareOverlay"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "シェアカード");
    ov.style.cssText = "position:fixed;inset:0;z-index:10001;background:rgba(3,4,8,.95);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:18px;box-sizing:border-box;";
    var img = document.createElement("img");
    img.src = url; img.alt = "CODE " + ch.code + " 解放カード";
    img.style.cssText = "max-width:min(92vw,420px);max-height:66dvh;width:auto;height:auto;border:1px solid rgba(255,15,99,.6);";
    var note = document.createElement("p");
    note.textContent = "画像を長押しでも保存できます";
    note.style.cssText = "color:#c9d6e4;font-size:13px;margin:0;";
    var row = document.createElement("div");
    row.style.cssText = "display:flex;gap:10px;flex-wrap:wrap;justify-content:center;";
    var file = new File([blob], "sug-code-" + ch.code + ".png", { type: "image/png" });
    var canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
    var shareBtn = mkBtn(canShare ? "シェアする" : "画像を保存する", true);
    shareBtn.addEventListener("click", function () {
      if (canShare) navigator.share({ files: [file], title: "S.u.G OSAKA CODE " + ch.code + " 解放" }).catch(function () {});
      else {
        var a = document.createElement("a");
        a.href = url; a.download = file.name;
        document.body.appendChild(a); a.click(); a.remove();
      }
    });
    var closeBtn = mkBtn("閉じる", false);
    closeBtn.addEventListener("click", function () { ov.remove(); URL.revokeObjectURL(url); });
    row.appendChild(shareBtn); row.appendChild(closeBtn);
    ov.appendChild(img); ov.appendChild(note); ov.appendChild(row);
    document.body.appendChild(ov);
  }
  function shareCard(ch, rows) {
    drawCard(ch, rows).then(function (cv) {
      cv.toBlob(function (blob) { if (blob) showSharePreview(blob, ch); }, "image/png");
    });
  }

  /* 解放演出: 暗転→CODEカウント→キャラ出現→称号 */
  function playUnlock(code, rows) {
    var ch = CHARS[code];
    var isNew = unlock(code);
    renderCollection();
    var old = document.getElementById("sugGachaOverlay");
    if (old) old.remove();
    var ov = document.createElement("div");
    ov.id = "sugGachaOverlay"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "CODE解放");
    ov.style.cssText = "position:fixed;inset:0;z-index:10000;background:rgba(2,3,7,.97);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:20px;box-sizing:border-box;text-align:center;color:#fff;";
    var label = document.createElement("div");
    label.textContent = "CODE SEARCHING…";
    label.style.cssText = "color:#FF0F63;font-weight:800;letter-spacing:.25em;font-size:14px;";
    var codeEl = document.createElement("div");
    codeEl.textContent = "CODE ???";
    codeEl.style.cssText = "font-size:56px;font-weight:900;letter-spacing:.08em;";
    var img = document.createElement("img");
    img.src = ch.img; img.alt = ch.name;
    img.style.cssText = "max-width:min(72vw,340px);max-height:38dvh;width:auto;height:auto;opacity:0;transform:scale(.7);transition:opacity .45s,transform .45s cubic-bezier(.2,1.6,.4,1);filter:drop-shadow(0 0 34px rgba(255,15,99,.75));";
    var titleEl = document.createElement("div");
    titleEl.style.cssText = "font-size:30px;font-weight:900;opacity:0;transition:opacity .4s;";
    var lineEl = document.createElement("p");
    lineEl.style.cssText = "margin:0;max-width:520px;color:#DCE6F7;font-size:15px;line-height:1.7;opacity:0;transition:opacity .4s;";
    var row = document.createElement("div");
    row.style.cssText = "display:flex;gap:10px;flex-wrap:wrap;justify-content:center;opacity:0;transition:opacity .4s;";
    var shareBtn = mkBtn("解放カードをシェア", true);
    shareBtn.addEventListener("click", function () { shareCard(ch, rows); });
    var closeBtn = mkBtn("コレクションを見る", false);
    closeBtn.addEventListener("click", function () {
      ov.remove();
      var col = document.getElementById("sugCodeCollection");
      if (col) col.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    row.appendChild(shareBtn); row.appendChild(closeBtn);
    ov.appendChild(label); ov.appendChild(codeEl); ov.appendChild(img);
    ov.appendChild(titleEl); ov.appendChild(lineEl); ov.appendChild(row);
    document.body.appendChild(ov);

    var ticks = 0;
    var timer = setInterval(function () {
      ticks++;
      codeEl.textContent = "CODE " + String(Math.floor(Math.random() * 1000)).padStart(3, "0");
      if (ticks >= 14) {
        clearInterval(timer);
        label.textContent = isNew ? "NEW CODE UNLOCKED" : "CODE UNLOCKED";
        codeEl.textContent = "CODE " + ch.code;
        codeEl.style.color = "#FF0F63";
        img.style.opacity = "1"; img.style.transform = "scale(1)";
        titleEl.textContent = "「" + ch.title + "」";
        lineEl.textContent = ch.line;
        setTimeout(function () {
          titleEl.style.opacity = "1"; lineEl.style.opacity = "1"; row.style.opacity = "1";
        }, 350);
      }
    }, 80);
  }

  /* コレクション表示 */
  function renderCollection() {
    var wrapEl = document.getElementById("sugCodeCollection");
    if (!wrapEl) return;
    var c = loadCollection();
    var got = ORDER.filter(function (code) { return c[code]; }).length;
    wrapEl.innerHTML = "";
    var head = document.createElement("div");
    head.textContent = "CODE COLLECTION　" + got + " / " + ORDER.length;
    head.style.cssText = "font-weight:900;letter-spacing:.18em;color:#FF0F63;font-size:13px;margin-bottom:10px;";
    wrapEl.appendChild(head);
    var grid = document.createElement("div");
    grid.style.cssText = "display:grid;grid-template-columns:repeat(3,1fr);gap:10px;";
    ORDER.concat(["???"]).forEach(function (code) {
      var cell = document.createElement("div");
      cell.style.cssText = "border:1px solid rgba(255,15,99,.45);border-radius:14px;padding:10px 6px;text-align:center;background:rgba(255,255,255,.04);box-sizing:border-box;";
      var unlocked = code !== "???" && !!c[code];
      if (code !== "???") {
        var img = document.createElement("img");
        img.src = CHARS[code].img; img.alt = unlocked ? CHARS[code].name : "未解放CODE";
        img.loading = "lazy";
        img.style.cssText = "width:100%;max-width:96px;height:96px;object-fit:contain;" +
          (unlocked ? "" : "filter:brightness(0);opacity:.35;");
        cell.appendChild(img);
      } else {
        var q = document.createElement("div");
        q.textContent = "?";
        q.style.cssText = "height:96px;display:flex;align-items:center;justify-content:center;font-size:44px;font-weight:900;color:rgba(255,255,255,.35);";
        cell.appendChild(q);
      }
      var cap = document.createElement("div");
      cap.textContent = unlocked ? "CODE " + code + "「" + CHARS[code].title + "」"
                                 : "CODE " + code;
      cap.style.cssText = "font-size:11px;font-weight:700;color:" + (unlocked ? "#fff" : "#8A99AD") + ";margin-top:6px;line-height:1.5;";
      cell.appendChild(cap);
      grid.appendChild(cell);
    });
    wrapEl.appendChild(grid);
    var note = document.createElement("p");
    note.textContent = "測定・対話の結果タイプで解放CODEが変わります。コレクションはこの端末内にのみ保存されます。";
    note.style.cssText = "color:#8A99AD;font-size:12px;line-height:1.7;margin:10px 0 0;";
    wrapEl.appendChild(note);
  }

  function initMeasure() {
    var grid = document.querySelector(".mp-metrics");
    if (!grid || document.getElementById("btnCodeGacha")) return;
    var btn = document.createElement("button");
    btn.id = "btnCodeGacha"; btn.type = "button";
    btn.className = "btn btn-ghost";
    btn.textContent = "CODE解放ガチャを引く";
    btn.style.cssText = "margin-top:12px;width:100%;min-height:52px;font-weight:900;";
    btn.disabled = true; btn.style.opacity = "0.45";
    grid.parentNode.insertBefore(btn, grid.nextSibling);
    var col = document.createElement("div");
    col.id = "sugCodeCollection";
    col.style.cssText = "margin-top:20px;";
    btn.parentNode.insertBefore(col, btn.nextSibling);
    renderCollection();
    function refresh() {
      var has = judgeMeasure() !== null;
      btn.disabled = !has;
      btn.style.opacity = has ? "1" : "0.45";
    }
    btn.addEventListener("click", function () {
      var code = judgeMeasure();
      if (code) playUnlock(code, measureRows());
    });
    /* 測定停止時に自動で解放演出（値が入っている場合のみ） */
    var stopBtn = document.getElementById("btnMpStop");
    if (stopBtn) stopBtn.addEventListener("click", function () {
      setTimeout(function () {
        var code = judgeMeasure();
        if (code) playUnlock(code, measureRows());
      }, 400);
    });
    new MutationObserver(refresh).observe(grid, { childList: true, subtree: true, characterData: true });
    refresh();
  }

  function initDialogue() {
    var body = document.getElementById("interviewBody");
    if (!body) return;
    function refresh() {
      var badge = document.getElementById("interviewStepBadge");
      var done = badge && badge.textContent.trim() === "ANALYSIS COMPLETE";
      var existing = document.getElementById("btnCodeGachaDialogue");
      if (!done) { if (existing) existing.remove(); return; }
      if (existing) return;
      var rows = dialogueRows();
      if (!rows.length) return;
      var btn = document.createElement("button");
      btn.id = "btnCodeGachaDialogue"; btn.type = "button";
      btn.className = "btn btn-ghost";
      btn.textContent = "CODE解放ガチャを引く";
      btn.style.cssText = "margin-top:12px;width:100%;min-height:52px;font-weight:900;";
      btn.addEventListener("click", function () {
        var r = dialogueRows();
        if (r.length) playUnlock(judgeDialogue(r), r);
      });
      body.appendChild(btn);
    }
    new MutationObserver(refresh).observe(body, { childList: true, subtree: true });
    var badge = document.getElementById("interviewStepBadge");
    if (badge) new MutationObserver(refresh).observe(badge, { childList: true, characterData: true, subtree: true });
    refresh();
  }

  /* 検証用フック（表示・外部送信なし） */
  window.__sugCodeGacha = { judgeMeasure: judgeMeasure, judgeDialogue: judgeDialogue,
    playUnlock: playUnlock, drawCard: drawCard, loadCollection: loadCollection, CHARS: CHARS };

  function init() { initMeasure(); initDialogue(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
