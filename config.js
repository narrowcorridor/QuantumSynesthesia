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

  // One entry per painting. The number is what goes after ?p= in the web address.
  // "animations" = which ones that painting offers (leave it out to offer all of them).
  PAINTINGS: {
    "1": { name: "Frame 1 (iPad 1)", animations: ["towers", "lava", "waves", "rain", "white"] },
    "2": { name: "Frame 2 (iPad 2)", animations: ["towers", "lava", "waves", "rain", "white"] },
    "3": { name: "Frame 3 (phone)",  animations: ["towers", "lava", "waves", "rain", "white"] }
  },

  TITLE: "Painting"
};
