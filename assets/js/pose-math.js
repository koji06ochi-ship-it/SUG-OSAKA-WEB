/* S.u.G Pose Math: shared coordinate transform + measurement geometry.
   Pure functions only. Used by the MediaPipe lab in index.html and by
   tests/pose-math.test.mjs. No DOM, no network. */
(function (global) {
  "use strict";

  var VISIBILITY_MIN = 0.5;

  function isUsable(pt, minVisibility) {
    if (!pt || !isFinite(pt.x) || !isFinite(pt.y)) return false;
    var min = (typeof minVisibility === "number") ? minVisibility : VISIBILITY_MIN;
    if (typeof pt.visibility === "number" && pt.visibility < min) return false;
    if (typeof pt.presence === "number" && pt.presence < min) return false;
    return true;
  }

  /* Map a normalized landmark (x,y in 0..1 of the raw camera frame) to CSS
     pixels inside the display box, reproducing exactly how the browser
     paints the <video> with the given object-fit and mirroring.
     view = {boxW, boxH, videoW, videoH, fit: 'contain'|'cover', mirrored: bool} */
  function fitTransform(view) {
    var boxW = view.boxW, boxH = view.boxH, vw = view.videoW, vh = view.videoH;
    if (!(boxW > 0 && boxH > 0 && vw > 0 && vh > 0)) return null;
    var scale = view.fit === "cover"
      ? Math.max(boxW / vw, boxH / vh)
      : Math.min(boxW / vw, boxH / vh);
    var dispW = vw * scale, dispH = vh * scale;
    return {
      scale: scale,
      dispW: dispW,
      dispH: dispH,
      offsetX: (boxW - dispW) / 2,
      offsetY: (boxH - dispH) / 2,
      boxW: boxW,
      boxH: boxH,
      mirrored: !!view.mirrored
    };
  }

  function toDisplay(pt, t) {
    if (!pt || !t) return null;
    var x = t.offsetX + pt.x * t.dispW;
    var y = t.offsetY + pt.y * t.dispH;
    if (t.mirrored) x = t.boxW - x;
    return { x: x, y: y };
  }

  /* Joint angle at b, in degrees, in the image plane.
     Normalized coordinates must be scaled by the frame aspect first:
     x by videoW, y by videoH. Skipping this distorts angles whenever the
     frame is not square (e.g. a 9:16 phone camera). */
  function angleDeg(a, b, c, videoW, videoH) {
    if (!isUsable(a) || !isUsable(b) || !isUsable(c)) return null;
    var w = videoW > 0 ? videoW : 1, h = videoH > 0 ? videoH : 1;
    var abx = (a.x - b.x) * w, aby = (a.y - b.y) * h;
    var cbx = (c.x - b.x) * w, cby = (c.y - b.y) * h;
    var mag = Math.hypot(abx, aby) * Math.hypot(cbx, cby);
    if (!mag) return null;
    var cos = Math.min(1, Math.max(-1, (abx * cbx + aby * cby) / mag));
    return Math.acos(cos) * 180 / Math.PI;
  }

  /* Tilt of the line left->right against horizontal, degrees, aspect
     corrected. Positive when the anatomical-left point sits lower in the
     image (larger y) than the anatomical-right point. */
  function tiltDeg(leftPt, rightPt, videoW, videoH) {
    if (!isUsable(leftPt) || !isUsable(rightPt)) return null;
    var w = videoW > 0 ? videoW : 1, h = videoH > 0 ? videoH : 1;
    var dy = (leftPt.y - rightPt.y) * h;
    var dx = Math.abs(leftPt.x - rightPt.x) * w;
    if (!dx && !dy) return null;
    return Math.atan2(dy, dx) * 180 / Math.PI;
  }

  var api = {
    VISIBILITY_MIN: VISIBILITY_MIN,
    isUsable: isUsable,
    fitTransform: fitTransform,
    toDisplay: toDisplay,
    angleDeg: angleDeg,
    tiltDeg: tiltDeg
  };
  global.SUGPoseMath = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
