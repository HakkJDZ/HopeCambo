// ==========================================================
// Configuration — replace with your real Bakong ID if needed
// ==========================================================
var BAKONG_ACCOUNT_ID = "hopecambo@aba";
var MERCHANT_NAME = "HopeCambo";
var MERCHANT_CITY = "Phnom Penh";
var KHR_PER_USD = 4100;

var activeDonation = null;
var activeCurrency = "USD";
var countdownInterval = null;
var remainingSeconds = 180;

// Helper to safely escape user text for HTML display
function escapeHtml(str) {
    var div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
}

// 1. ANIMATION & INITIALIZATION
window.addEventListener("load", function () {
    var formBox = document.querySelector(".form-box");
    formBox.style.opacity = "0";
    formBox.style.transition = "opacity 0.8s";
    setTimeout(function () { formBox.style.opacity = "1"; }, 100);

    // Pre-select campaign if passed in URL (e.g. donate.html?campaign=water)
    var selectedCampaign = new URLSearchParams(window.location.search).get("campaign");
    var campaignSelect = document.getElementById("campaign-select");
    if (selectedCampaign && campaignSelect) {
        campaignSelect.value = selectedCampaign;
    }

    // Pre-fill full name if saved during sign up
    var savedName = sessionStorage.getItem("userName");
    var nameInput = document.getElementById("full-name");
    if (savedName && nameInput && !nameInput.value) {
        nameInput.value = savedName;
    }

    // Clear custom amount when user clicks a preset radio option
    var presetRadios = document.querySelectorAll("input[name='amount']");
    var customInput = document.getElementById("custom-amount");
    presetRadios.forEach(function (radio) {
        radio.addEventListener("change", function () {
            if (customInput) customInput.value = "";
        });
    });

    setupKHQRModalEvents();
});

// 2. FORM SUBMIT -> VALIDATE & OPEN KHQR / BAKONG POPUP
document.querySelector("form").addEventListener("submit", function (event) {
    event.preventDefault();

    var name = document.getElementById("full-name").value.trim();
    var email = sessionStorage.getItem("userEmail") || "";
    var frequencyEl = document.querySelector("input[name='frequency']:checked");
    var frequency = frequencyEl ? frequencyEl.value : "one-time";

    var customVal = document.getElementById("custom-amount").value.trim();
    var presetEl = document.querySelector("input[name='amount']:checked");
    var amountUsd = customVal !== "" ? parseFloat(customVal) : (presetEl ? parseFloat(presetEl.value) : 0);

    var campaignSelect = document.getElementById("campaign-select");
    var campaignLabel = campaignSelect.options[campaignSelect.selectedIndex].text;

    // Remove old error message if any
    var old = document.getElementById("error-msg");
    if (old) old.remove();

    if (name === "") {
        showFormError("Please enter your full name.");
        return;
    }
    if (isNaN(amountUsd) || amountUsd <= 0) {
        showFormError("Please select or enter a valid donation amount.");
        return;
    }

    // Save pending donation and open KHQR / Bakong popup
    var refCode = "HC" + Math.floor(100000 + Math.random() * 900000);
    activeDonation = {
        name: name,
        email: email,
        frequency: frequency,
        amountUsd: amountUsd,
        campaign: campaignLabel,
        refCode: refCode
    };
    activeCurrency = "USD";
    openKHQRModal();
});

function showFormError(message) {
    var msg = document.createElement("p");
    msg.id = "error-msg";
    msg.className = "error-msg";
    msg.textContent = message;
    document.querySelector("form").prepend(msg);
}

// 3. KHQR POPUP LOGIC
function openKHQRModal() {
    var modal = document.getElementById("khqr-modal");
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";

    // Reset currency toggle buttons to USD
    document.querySelectorAll(".currency-btn").forEach(function (btn) {
        btn.classList.toggle("active", btn.dataset.currency === activeCurrency);
    });

    // Reset confirm button state
    var confirmBtn = document.getElementById("khqr-confirm-btn");
    confirmBtn.disabled = false;
    confirmBtn.textContent = "I Have Paid (Confirm)";

    renderActiveKHQR();
    startCountdown(180);
}

function closeKHQRModal() {
    var modal = document.getElementById("khqr-modal");
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    stopCountdown();
}

function renderActiveKHQR() {
    if (!activeDonation) return;

    var isKHR = activeCurrency === "KHR";
    var displayAmount = isKHR
        ? Math.round(activeDonation.amountUsd * KHR_PER_USD)
        : activeDonation.amountUsd;

    document.getElementById("khqr-amount-text").textContent = isKHR
        ? displayAmount.toLocaleString("en-US") + " \u17DB"
        : "$" + displayAmount.toFixed(2);
    document.getElementById("khqr-currency-label").textContent = activeCurrency;
    document.getElementById("khqr-campaign-label").textContent =
        activeDonation.campaign + " (" + (activeDonation.frequency === "monthly" ? "Monthly" : "One-Time") + ")";
    document.getElementById("khqr-ref-text").textContent =
        "Reference: " + activeDonation.refCode + " | Donor: " + activeDonation.name;

    var khqrString = window.KHQR.buildKHQRString({
        bakongId: BAKONG_ACCOUNT_ID,
        merchantName: MERCHANT_NAME,
        merchantCity: MERCHANT_CITY,
        amount: displayAmount,
        currency: activeCurrency,
        billNumber: activeDonation.refCode
    });

    var canvas = document.getElementById("khqr-canvas");
    window.KHQR.renderQRToCanvas(canvas, khqrString, 185);
}

function startCountdown(seconds) {
    stopCountdown();
    remainingSeconds = seconds;
    var timerText = document.getElementById("khqr-timer-text");
    var refreshBtn = document.getElementById("khqr-refresh-btn");
    var confirmBtn = document.getElementById("khqr-confirm-btn");

    refreshBtn.style.display = "none";
    confirmBtn.disabled = false;

    function updateDisplay() {
        var mins = Math.floor(remainingSeconds / 60);
        var secs = remainingSeconds % 60;
        var mm = mins < 10 ? "0" + mins : String(mins);
        var ss = secs < 10 ? "0" + secs : String(secs);
        timerText.textContent = "QR expires in " + mm + ":" + ss;
    }

    updateDisplay();
    countdownInterval = setInterval(function () {
        remainingSeconds--;
        if (remainingSeconds <= 0) {
            stopCountdown();
            timerText.textContent = "QR expired.";
            refreshBtn.style.display = "inline";
            confirmBtn.disabled = true;
            return;
        }
        updateDisplay();
    }, 1000);
}

function stopCountdown() {
    if (countdownInterval) {
        clearInterval(countdownInterval);
        countdownInterval = null;
    }
}

function setupKHQRModalEvents() {
    var modal = document.getElementById("khqr-modal");
    var closeBtn = document.getElementById("khqr-close-btn");
    var cancelBtn = document.getElementById("khqr-cancel-btn");
    var confirmBtn = document.getElementById("khqr-confirm-btn");
    var downloadBtn = document.getElementById("khqr-download-btn");
    var refreshBtn = document.getElementById("khqr-refresh-btn");

    closeBtn.addEventListener("click", closeKHQRModal);
    cancelBtn.addEventListener("click", closeKHQRModal);

    // Close if clicking outside the KHQR card
    modal.addEventListener("click", function (e) {
        if (e.target === modal) closeKHQRModal();
    });

    // Currency switcher (USD / KHR)
    document.querySelectorAll(".currency-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
            activeCurrency = btn.dataset.currency;
            document.querySelectorAll(".currency-btn").forEach(function (b) {
                b.classList.toggle("active", b === btn);
            });
            renderActiveKHQR();
        });
    });

    // Regenerate expired QR
    refreshBtn.addEventListener("click", function () {
        if (!activeDonation) return;
        activeDonation.refCode = "HC" + Math.floor(100000 + Math.random() * 900000);
        renderActiveKHQR();
        startCountdown(180);
    });

    // Download QR PNG
    downloadBtn.addEventListener("click", function () {
        var canvas = document.getElementById("khqr-canvas");
        var link = document.createElement("a");
        link.download = "KHQR-" + (activeDonation ? activeDonation.refCode : "HopeCambo") + ".png";
        link.href = canvas.toDataURL("image/png");
        link.click();
    });

    // Confirm Payment -> simulate Bakong check -> show Thank You normally
    confirmBtn.addEventListener("click", function () {
        if (!activeDonation) return;
        confirmBtn.disabled = true;
        confirmBtn.textContent = "Verifying Bakong payment...";

        setTimeout(function () {
            closeKHQRModal();
            showThankYouScreen(activeDonation, activeCurrency);
        }, 1000);
    });
}

// 4. THANK YOU SCREEN (shown after KHQR payment completes)
function showThankYouScreen(donation, currency) {
    var amountFormatted = currency === "KHR"
        ? Math.round(donation.amountUsd * KHR_PER_USD).toLocaleString("en-US") + " KHR ($" + donation.amountUsd.toFixed(2) + ")"
        : "$" + donation.amountUsd.toFixed(2) + " USD";

    var emailText = donation.email
        ? " We'll email your receipt to " + escapeHtml(donation.email) + "."
        : "";

    var formSection = document.querySelector(".form-section");
    formSection.innerHTML =
        "<div class='form-box pop thank-you-box'>" +
        "<span class='material-icons thank-icon'>check_circle</span>" +
        "<h2>Thank You, " + escapeHtml(donation.name) + "!</h2>" +
        "<p>Your KHQR / Bakong donation was received." + emailText + "</p>" +
        "<div class='thank-you-receipt'>" +
        "<p><span>Amount Paid</span><strong>" + escapeHtml(amountFormatted) + "</strong></p>" +
        "<p><span>Campaign</span><strong>" + escapeHtml(donation.campaign) + "</strong></p>" +
        "<p><span>Payment Method</span><strong>KHQR / Bakong</strong></p>" +
        "<p><span>Reference</span><strong>" + escapeHtml(donation.refCode) + "</strong></p>" +
        "</div>" +
        "<a href='index.html' class='submit-btn' style='display:inline-block;margin-top:1.5rem'>Back to Home</a>" +
        "</div>";
    formSection.scrollIntoView({ behavior: "smooth", block: "start" });
}
