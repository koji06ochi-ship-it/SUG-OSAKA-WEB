// S.u.G OSAKA Instagram auto-reflection.
// Priority: (1) own API /api/instagram (Vercel, INSTAGRAM_ACCESS_TOKEN)
//           (2) existing Behold feed
//           (3) account link fallback. Credentials and endpoints are unchanged.
(function () {
  var BEHOLD_FEED = "https://feeds.behold.so/EOU475Uzd3dkeWdPn3RH";
  var roots = [
    document.getElementById("instagram-behold-top"),
    document.getElementById("instagram-behold")
  ].filter(Boolean);
  if (!roots.length) return;

  function normalizeOwn(data) {
    return (data || []).map(function (p) {
      return {
        permalink: p.permalink,
        img: p.thumbnail_url || p.media_url,
        caption: p.caption || "",
        type: p.media_type || ""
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
        type: p.mediaType || ""
      };
    }).filter(function (p) { return p.permalink && p.img; });
  }
  function render(posts) {
    if (!posts.length) return false;
    var slice = posts.slice(0, 6);
    roots.forEach(function (r) {
      r.textContent = "";
      var rail = document.createElement("div");
      rail.className = "ig-rail";
      var dots = document.createElement("div");
      dots.className = "ig-dots";
      slice.forEach(function (p, i) {
        var a = document.createElement("a");
        a.className = "ig-card";
        a.href = p.permalink;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        var img = document.createElement("img");
        img.src = p.img;
        img.alt = (p.caption || "S.u.G OSAKA Instagram投稿").slice(0, 80);
        img.loading = "lazy";
        a.appendChild(img);
        if (p.caption) {
          var c = document.createElement("span");
          c.className = "ig-cap";
          c.textContent = p.caption.split("\n")[0];
          a.appendChild(c);
        }
        rail.appendChild(a);
        var dot = document.createElement("button");
        dot.type = "button";
        dot.setAttribute("aria-label", String(i + 1));
        if (i === 0) dot.className = "is-on";
        dot.addEventListener("click", function () {
          var card = rail.children[i];
          if (card) rail.scrollTo({ left: card.offsetLeft, behavior: "smooth" });
        });
        dots.appendChild(dot);
      });
      rail.addEventListener("scroll", function () {
        var best = 0;
        var dist = Infinity;
        Array.prototype.forEach.call(rail.children, function (card, i) {
          var d = Math.abs(card.offsetLeft - rail.scrollLeft);
          if (d < dist) { dist = d; best = i; }
        });
        Array.prototype.forEach.call(dots.children, function (dot, i) {
          dot.classList.toggle("is-on", i === best);
        });
      }, { passive: true });
      r.appendChild(rail);
      r.appendChild(dots);
    });
    return true;
  }
  function fallback() {
    var html = '<p><a class="news-all" href="https://www.instagram.com/ko_ji.sug/" target="_blank" rel="noopener noreferrer">@ko_ji.sug をInstagramで見る</a></p>';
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
