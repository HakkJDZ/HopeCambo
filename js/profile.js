// Load user info from sessionStorage onto the profile page
var email = sessionStorage.getItem("userEmail") || "";
var name  = sessionStorage.getItem("userName")  || email.split("@")[0] || "Guest";

// If not logged in, send to login
if (!sessionStorage.getItem("loggedIn")) {
    window.location.href = "login.html";
}

// Fill in the page (DOM Manipulation)
document.getElementById("avatar").textContent       = name.charAt(0).toUpperCase();
document.getElementById("profile-name").textContent = name;
document.getElementById("profile-email").textContent = email;
document.getElementById("info-email").textContent   = email;

// Sign Out – clear session and go home
function signOut() {
    sessionStorage.clear();
    window.location.href = "index.html";
}
