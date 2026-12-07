// ===== EDIT THIS FILE =====
window.PAINTING = {
  // Paste your Firebase Realtime Database address here (see SETUP.txt step 1).
  // Leave as-is to test: the phone page and iPad page then only talk to each other in the SAME browser.
  DB_URL: "https://quantumsynesthesia-default-rtdb.firebaseio.com/",

  // The animations, in the order they show on the phone. Each "id" must match one in controls.js.
  ANIMATIONS: [
    { id: "towers", name: "Pixel Towers" },
    { id: "lava",   name: "Lava Lamp" },
    { id: "waves",  name: "Waves" },
    { id: "rain",   name: "Digital Rain" },
    { id: "white",  name: "Bright White" }
  ],

  TITLE: "Painting"
};
