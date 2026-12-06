// Count up a number from 0 to the target, then add a suffix
function countUp(id, target, suffix) {
    var el = document.getElementById(id);
    var count = 0;

    var timer = setInterval(function () {
        count++;
        el.textContent = count + suffix;  // DOM: update the text on the page

        if (count >= target) {
            clearInterval(timer); // stop when done
        }
    }, 30); // runs every 30ms
}

// Toggle extra details for a clicked campaign card
function toggleCampaignInfo(btn) {
    var cardBody = btn.closest(".card-body");
    var details = cardBody.querySelector(".campaign-details");
    var isHidden = details.hasAttribute("hidden");

    if (isHidden) {
        details.removeAttribute("hidden");
        btn.textContent = "Hide Details";
    } else {
        details.setAttribute("hidden", "");
        btn.textContent = "More Details";
    }
}

// Start all 3 counters when the page loads
window.addEventListener("load", function () {
    countUp("stat1", 120, "K+");
    countUp("stat2", 45,  "+");
    countUp("stat3", 98,  "%");
});