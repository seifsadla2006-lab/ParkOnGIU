
/*
  ParkOnGIU - Pin My Spot
  Owner: Seif Samir
  Student ID: 19002410
*/

const KEY = "parkongiu_active_session";
const TAKEN_KEY = "parkongiu_demo_taken";

const map = document.getElementById("pinMap");
const image = document.getElementById("pinMapImage");
const preview = document.getElementById("previewPin");
const saved = document.getElementById("savedPin");
const confirmBtn = document.getElementById("confirmPin");
const cancelBtn = document.getElementById("cancelPin");
const message = document.getElementById("pinMessage");
const details = document.getElementById("activeDetails");
const timeText = document.getElementById("checkInDetails");

let selection = null;
let selectedDemoId = null;

// Demonstration pins, not real parking reports.
// Positions are percentages of the campus map.
const spots = [
  [12, 27, "red"], [20, 28, "red"],
  [30, 28, "red"], [43, 28, "red"],
  [58, 28, "green"], [72, 28, "red"],
  [88, 28, "red"], [93, 31, "red"],

  [10, 36, "red"], [24, 36, "green"],
  [39, 36, "red"], [53, 36, "red"],
  [69, 36, "red"], [85, 36, "green"],

  [12, 44, "red"], [27, 44, "red"],
  [42, 44, "green"], [59, 44, "red"],
  [74, 44, "red"], [89, 44, "red"],

  [15, 51, "green"], [31, 51, "red"],
  [48, 51, "red"], [65, 51, "red"],
  [81, 51, "red"], [92, 51, "green"],

  [39, 59, "red"], [65, 59, "red"]
];

const layer = document.createElement("div");
layer.className = "demo-pins-layer";
map.appendChild(layer);

function getSession() {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

function getTakenIds() {
  try {
    return JSON.parse(
      localStorage.getItem(TAKEN_KEY) || "[]"
    );
  } catch {
    return [];
  }
}

function positionPin(pin, point) {
  pin.style.left = point.x + "%";
  pin.style.top = point.y + "%";
}

function showSession() {
  const session = getSession();

  if (!session) {
    saved.hidden = true;
    details.hidden = true;
    return;
  }

  positionPin(saved, session);
  saved.hidden = false;
  details.hidden = false;

  timeText.textContent =
    "Checked in: " +
    new Date(session.checkInTime).toLocaleString();
}

// Draw demonstration parking reports
function renderDemoPins() {
  layer.innerHTML = "";
  const taken = getTakenIds();

  spots.forEach(function(spot, index) {
    if (taken.includes(index)) return;

    const [x, y, color] = spot;

    const pin = document.createElement("button");
    pin.type = "button";
    pin.className = "demo-pin " + color;
    pin.style.left = x + "%";
    pin.style.top = y + "%";
    pin.textContent = "●";

    pin.setAttribute(
      "aria-label",
      color === "red"
        ? "Occupied demonstration spot"
        : "Recently freed demonstration spot"
    );

    pin.addEventListener("click", function(event) {
      event.stopPropagation();

      if (color === "red") {
        message.textContent =
          "This demonstration spot is occupied.";
        return;
      }

      chooseLocation({x, y}, index);
    });

    layer.appendChild(pin);
  });
}

// Display the yellow preview pin
function chooseLocation(point, demoId = null) {
  selection = point;
  selectedDemoId = demoId;

  positionPin(preview, selection);
  preview.hidden = false;

  if (getSession()) {
    confirmBtn.disabled = true;
    message.textContent =
      "Location selected. End your current " +
      "session before checking in again.";
  } else {
    confirmBtn.disabled = false;
    message.textContent =
      "Location selected! Confirm your check-in " +
      "or tap somewhere else to move your pin.";
  }
}

// Tap anywhere else on the image
map.addEventListener("click", function(event) {
  const rect = image.getBoundingClientRect();

  if (!rect.width || !rect.height) return;

  const x = Math.max(0, Math.min(100,
    (event.clientX - rect.left) /
    rect.width * 100
  ));

  const y = Math.max(0, Math.min(100,
    (event.clientY - rect.top) /
    rect.height * 100
  ));

  chooseLocation({x, y});
});

// Confirm check-in
confirmBtn.addEventListener("click", function() {
  if (getSession()) {
    message.textContent =
      "End your current session first.";
    return;
  }

  if (!selection) {
    message.textContent =
      "Choose where you parked.";
    return;
  }

  const session = {
    id: Date.now().toString(),
    x: selection.x,
    y: selection.y,
    checkInTime: new Date().toISOString(),
    status: "occupied",
    leavingSoon: false
  };

  try {
    localStorage.setItem(
      KEY, JSON.stringify(session)
    );

    if (selectedDemoId !== null) {
      const taken = getTakenIds();
      taken.push(selectedDemoId);
      localStorage.setItem(
        TAKEN_KEY, JSON.stringify(taken)
      );
    }
  } catch (error) {
    message.textContent =
      "Unable to save parking location.";
    return;
  }

  preview.hidden = true;
  selection = null;
  selectedDemoId = null;
  confirmBtn.disabled = true;

  renderDemoPins();
  showSession();

  message.textContent =
    "Check-in successful! Your pin is now red.";
});

// Cancel selection
cancelBtn.addEventListener("click", function() {
  preview.hidden = true;
  selection = null;
  selectedDemoId = null;
  confirmBtn.disabled = true;

  message.textContent = "Selection cancelled.";
});

// Initial page display
renderDemoPins();
showSession();

message.textContent =
  "Demo parking reports are shown. " +
  "Tap a green pin or anywhere else on the map.";

