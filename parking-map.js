
const filter = document.getElementById("openingsOnly");
const pins = document.querySelectorAll(".parking-pin");
const message = document.getElementById("mapMessage");

filter.addEventListener("change", function () {
  let visibleOpenings = 0;

  pins.forEach(function (pin) {
    const isFreed = pin.dataset.status === "freed";
    const show = !filter.checked || isFreed;

    pin.hidden = !show;
    pin.style.display = show ? "flex" : "none";

    if (show && isFreed) {
      visibleOpenings++;
    }
  });

  if (filter.checked && visibleOpenings === 0) {
    message.textContent = "No recent openings reported.";
  } else {
    message.textContent = "Select a pin to view its details.";
  }
});

pins.forEach(function (pin) {
  pin.addEventListener("click", function () {
    if (pin.dataset.status === "occupied") {
      message.textContent = "This spot is marked Occupied.";
    } else {
      message.textContent =
        "Just freed — " + pin.dataset.minutes +
        " minutes ago.";
    }
  });
});
