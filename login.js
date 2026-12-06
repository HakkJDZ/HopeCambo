// ── Switch between Sign In and Sign Up tabs ──
function showTab(tab) {
    document.getElementById("form-signin").style.display = tab === "signin" ? "block" : "none";
    document.getElementById("form-signup").style.display = tab === "signup" ? "block" : "none";
    document.getElementById("tab-signin").classList.toggle("active", tab === "signin");
    document.getElementById("tab-signup").classList.toggle("active", tab === "signup");
}

// ── Sign In ──
function handleSignIn() {
    var email    = document.getElementById("signin-email").value.trim();
    var password = document.getElementById("signin-password").value.trim();
    var errorBox = document.getElementById("signin-error");

    // Validation
    if (email === "" || !email.includes("@")) {
        showError(errorBox, "Please enter a valid email address.");
        return;
    }
    if (password.length < 6) {
        showError(errorBox, "Password must be at least 6 characters.");
        return;
    }

    // Success – DOM: replace the box content
    errorBox.style.display = "none";
    showSuccess(email);
}

// ── Sign Up ──
function handleSignUp() {
    var name     = document.getElementById("signup-name").value.trim();
    var email    = document.getElementById("signup-email").value.trim();
    var password = document.getElementById("signup-password").value.trim();
    var errorBox = document.getElementById("signup-error");

    // Validation
    if (name === "") {
        showError(errorBox, "Please enter your full name.");
        return;
    }
    if (email === "" || !email.includes("@")) {
        showError(errorBox, "Please enter a valid email address.");
        return;
    }
    if (password.length < 6) {
        showError(errorBox, "Password must be at least 6 characters.");
        return;
    }

    // Success
    errorBox.style.display = "none";
    sessionStorage.setItem("userName", name);  // save name for profile
    showSuccess(email);
}

// ── Social Login ──
function socialLogin(provider) {
    alert(provider + " login is coming soon!");
}

// ── Helper: show error message ──
function showError(errorBox, message) {
    errorBox.textContent = message;
    errorBox.style.display = "block";
}

// ── Helper: replace box with success screen (DOM Manipulation) ──
function showSuccess(email) {
    // Remember that the user is logged in
    sessionStorage.setItem("loggedIn", "true");
    sessionStorage.setItem("userEmail", email);

    // If they came from the donate page, send them back there
    var from = new URLSearchParams(window.location.search).get("from");
    if (from === "donate") {
        window.location.href = "donate.html";
        return;
    }

    document.querySelector(".login-box").innerHTML =
        "<div class='success-box'>" +
        "<span class='material-icons success-icon'>check_circle</span>" +
        "<h2>You're in!</h2>" +
        "<p>Signed in as <strong>" + email + "</strong></p>" +
        "<a href='index.html' class='back-link'>Go to Home</a>" +
        "</div>";
}
