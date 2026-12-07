// What each animation is and which controls the phone page shows for it. (You normally don't edit this.)
(function () {
  function r(key, label, min, max, step, lo, hi, fmt, extra) { var o = { key: key, label: label, min: min, max: max, step: step, lo: lo, hi: hi, fmt: fmt }; for (var k in (extra || {})) o[k] = extra[k]; return o; }
  var COLOR = [ r("color", "Color amount", 0, 1, 0.02, "black & white", "full color", "pct"), r("hue", "Color (hue)", -180, 180, 5, "", "", "deg") ];
  window.ANIMS = {
    towers: { mod: "Towers", controls: [
      r("scale", "Pattern size", 0.4, 2.5, 0.05, "small", "big", "x"),
      r("speed", "Animation speed", 0, 3, 0.05, "paused", "fast", "speed"),
      { key: "palette", type: "palettes", label: "Color" },
      r("hue", "Shift the colors", -180, 180, 5, "", "", "deg")
    ] },
    lava: { mod: "Lava", controls: [
      r("count", "Number of blobs", 1, 12, 1, "few", "many", "int"),
      r("minSize", "Smallest blob", 1, 10, 0.5, "tiny", "big", "num"),
      r("maxSize", "Biggest blob", 3, 16, 0.5, "small", "huge", "num"),
      r("speed", "Animation speed", 0, 3, 0.05, "paused", "fast", "speed")
    ].concat(COLOR) },
    waves: { mod: "Waves", controls: [
      r("travel", "Wave travel speed", -3, 3, 0.1, "backward", "forward", "travel"),
      r("dir", "Wave direction", 0, 355, 5, "right (0°)", "up (90°)", "deg0", { arrow: true }),
      r("freq", "Wave frequency", 0, 1, 0.02, "few, wide", "many, thin", "pct"),
      r("soft", "Softness", 0, 1, 0.02, "sharp", "gradient", "pct"),
      r("noise", "Overall noise", 0, 2, 0.05, "straight", "very noisy", "x"),
      r("size", "Wave size", 0, 1, 0.02, "flat", "big wiggle", "pct"),
      r("jitter", "Jitteriness", 0, 1, 0.02, "smooth", "jittery", "pct"),
      r("speed", "Animation speed", 0, 3, 0.05, "paused", "fast", "speed")
    ].concat(COLOR) },
    white: { mod: "White", controls: [
      r("brightness", "Brightness", 0.1, 1, 0.02, "dim", "full white", "pct"),
      r("warmth", "Warmth", -1, 1, 0.05, "cool white", "warm white", "num"),
      r("breathe", "Slow breathing glow", 0, 1, 0.02, "steady", "pulsing", "pct")
    ] },
    rain: { mod: "Rain", controls: [
      r("speed", "Fall speed", 0, 3, 0.05, "paused", "fast", "speed"),
      r("size", "Character size", 0, 1, 0.02, "small", "big", "pct"),
      r("density", "Rain density", 0, 1, 0.02, "sparse", "heavy", "pct"),
      r("trail", "Trail length", 0, 1, 0.02, "short", "long", "pct"),
      r("flicker", "Character flicker", 0, 1, 0.02, "steady", "busy", "pct")
    ].concat(COLOR) }
  };
  window.fmtValue = function (f, v) {
    v = Number(v);
    switch (f) {
      case "pct": return Math.round(v * 100) + "%";
      case "x": return v.toFixed(2) + "x";
      case "speed": return v === 0 ? "paused" : v.toFixed(2) + "x";
      case "travel": return v === 0 ? "stopped" : (v < 0 ? "-" : "") + Math.abs(v).toFixed(1) + "x";
      case "deg": return (v > 0 ? "+" : "") + v + "°";
      case "deg0": return v + "°";
      case "int": return String(Math.round(v));
      default: return String(v);
    }
  };
  window.animDefaults = function (id) { return Object.assign({}, window[window.ANIMS[id].mod].defaults); };
})();
