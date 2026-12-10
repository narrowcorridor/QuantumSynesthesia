// Shared sync code for both pages. No libraries needed.
// State = { current: "<animation id>", settings: { "<animation id>": { ...that animation's controls } } }
(function () {
  var C = window.PAINTING;
  var demo = !C.DB_URL || C.DB_URL.indexOf("PASTE_") === 0;
  // Which painting is this?  Taken from the web address:  ...?p=1  (default 1).  Each painting has its own settings.
  var P = "1";
  try { var q = new URLSearchParams(location.search).get("p"); if (q && /^[A-Za-z0-9_-]{1,20}$/.test(q)) P = q; } catch (e) {}
  var base = demo ? null : C.DB_URL.replace(/\/$/, "") + "/painting/" + P;
  var bc = ("BroadcastChannel" in window) ? new BroadcastChannel("painting-demo-" + P) : null;
  var state = { current: null, settings: {} }, cbs = [];

  function emit() { cbs.forEach(function (cb) { try { cb(state); } catch (e) {} }); }
  function applyPut(path, data) {
    var p = path.split("/").filter(Boolean);
    if (p.length === 0) { state.current = (data && data.current) || null; state.settings = (data && data.settings) || {}; }
    else if (p[0] === "current") state.current = data;
    else if (p[0] === "settings") {
      if (p.length === 1) state.settings = data || {};
      else if (p.length === 2) state.settings[p[1]] = data || {};
      else { var o = state.settings[p[1]] = state.settings[p[1]] || {}; if (data === null) delete o[p[2]]; else o[p[2]] = data; }
    }
  }
  function save() { try { localStorage.setItem("painting-state-" + P, JSON.stringify(state)); } catch (e) {} }

  // The animations and title for THIS painting (see PAINTINGS in config.js). No entry = show them all.
  var mine = (C.PAINTINGS && C.PAINTINGS[P]) || {};
  var list = C.ANIMATIONS.filter(function (a) { return !mine.animations || mine.animations.indexOf(a.id) >= 0; });
  if (!list.length) list = C.ANIMATIONS;

  window.Sync = {
    demo: demo,
    id: P,
    animations: function () { return list; },
    title: function () { return mine.name || C.TITLE; },
    listen: function (onState, onStatus) {
      cbs.push(onState);
      if (demo) {
        try { var s = JSON.parse(localStorage.getItem("painting-state-" + P) || "null"); if (s && s.settings) state = s; } catch (e) {}
        onStatus && onStatus(true); emit();
        if (bc) bc.onmessage = function (e) { state = e.data; emit(); };
        return;
      }
      var es = new EventSource(base + ".json");
      es.addEventListener("put", function (e) { try { var m = JSON.parse(e.data); applyPut(m.path, m.data); emit(); } catch (_) {} });
      es.addEventListener("patch", function (e) {
        try { var m = JSON.parse(e.data); Object.keys(m.data || {}).forEach(function (k) { applyPut(m.path.replace(/\/$/, "") + "/" + k, m.data[k]); }); emit(); } catch (_) {}
      });
      es.onopen = function () { onStatus && onStatus(true); };
      es.onerror = function () { onStatus && onStatus(false); };   // reconnects by itself
    },
    setCurrent: function (id) { state.current = id; return put("current", id); },
    setSettings: function (id, obj) { state.settings[id] = obj; return put("settings/" + id, obj); }
  };
  function put(key, value) {
    if (demo) { save(); if (bc) bc.postMessage(state); return Promise.resolve(); }
    return fetch(base + "/" + key + ".json", { method: "PUT", body: JSON.stringify(value) });
  }
})();
