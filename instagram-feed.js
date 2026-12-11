// S.u.G OSAKA Instagram auto-reflection.
// Priority: (1) own API /api/instagram (Vercel, INSTAGRAM_ACCESS_TOKEN)
//           (2) existing Behold feed (re-auth on Behold side resumes updates)
//           (3) KNOWLEDGE STREAM link fallback. No code change needed after posting.
(function () {
  var BEHOLD_FEED = "https://feeds.behold.so/EOU475Uzd3dkeWdPn3RH";
  var roots = [
    document.getElementById("instagram-behold"),
    document.getElementById("instagram-behold-top")
  ].filter(Boolean);
  if (!roots.length) return;
  var root = roots[0]; // primary for source tracking

  var style = document.createElement("style");
  style.textContent =
    ".ig-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;width:100%}" +
    "@media(max-width:560px){.ig-grid{grid-template-columns:repeat(2,1fr)}}" +
    ".ig-item{position:relative;display:block;aspect-ratio:1/1;overflow:hidden;border:1px solid rgba(255,15,99,.35);background:#0a0a12}" +
    ".ig-item img{width:100%;height:100%;object-fit:cover;display:block}" +
    ".ig-item .ig-cap{position:absolute;left:0;right:0;bottom:0;padding:18px 8px 6px;font-size:11px;line-height:1.35;color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.82));display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}" +
    ".ig-item .ig-type{position:absolute;top:6px;right:8px;font-size:10px;letter-spacing:.12em;color:#fff;text-shadow:0 1px 4px #000}";
  document.head.appendChild(style);

  function normalizeOwn(data) {
    return (data || []).map(function (p) {
      return {
        permalink: p.permalink,
        img: p.thumbnail_url || p.media_url,
        caption: p.caption || "",
        type: p.media_type || "",
        timestamp: p.timestamp || ""
      };
    }).filter(function (p) { return p.permalink && p.img; });
  }
  function normalizeBehold(json) {
    return ((json && json.posts) || []).map(function (p) {
      var img = p.thumbnailUrl || p.mediaUrl;
      if (p.mediaType === "CAROUSEL_ALBUM" && p.children && p.children.length) {
        img = p.children[0].thumbnailUrl || p.children[0].mediaUrl || img;
      }
      return {
        permalink: p.permalink,
        img: img,
        caption: p.caption || "",
        type: p.mediaType || "",
        timestamp: p.timestamp || ""
      };
    }).filter(function (p) { return p.permalink && p.img; });
  }
  function render(posts) {
    if (!posts.length) return false;
    roots.forEach(function (r) {
      r.textContent = "";
      var grid = document.createElement("div");
      grid.className = "ig-grid";
      posts.slice(0, 6).forEach(function (p) {
      var a = document.createElement("a");
      a.className = "ig-item";
      a.href = p.permalink;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      var img = document.createElement("img");
      img.src = p.img;
      img.alt = (p.caption || "S.u.G OSAKA Instagram投稿").slice(0, 80);
      img.loading = "lazy";
      a.appendChild(img);
      if (p.type === "VIDEO") {
        var t = document.createElement("span");
        t.className = "ig-type";
        t.textContent = "REEL";
        a.appendChild(t);
      }
      if (p.caption) {
        var c = document.createElement("span");
        c.className = "ig-cap";
        c.textContent = p.caption.split("\n")[0];
        a.appendChild(c);
      }
      grid.appendChild(a);
    });
      r.appendChild(grid);
      r.dataset.igSource = posts[0].timestamp || "";
    });
    return true;
  }
  function fallback() {
    var html =
      '<div class="feedPlaceholder"><span>INSTAGRAM</span>' +
      "<strong>@ko_ji.sug</strong>" +
      '<p><a href="https://www.instagram.com/ko_ji.sug/" target="_blank" rel="noopener noreferrer">Instagramで最新投稿を見る</a>' +
      ' ／ <a href="news/">KNOWLEDGE STREAM</a></p></div>';
    roots.forEach(function (r) { r.innerHTML = html; });
  }
  function getJson(url) {
    return fetch(url, { credentials: "omit" }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }
  getJson("/api/instagram")
    .then(function (j) { if (!render(normalizeOwn(j.data))) throw new Error("empty"); })
    .catch(function () {
      return getJson(BEHOLD_FEED).then(function (j) {
        if (!render(normalizeBehold(j))) fallback();
      }).catch(fallback);
    });
})();
