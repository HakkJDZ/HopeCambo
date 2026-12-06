// Runs on every page — swaps "Sign In" for a user avatar when logged in
window.addEventListener("load", function () {
    var loggedIn = sessionStorage.getItem("loggedIn");
    var signinLink = document.querySelector(".signin-btn");

    if (loggedIn && signinLink) {
        var email = sessionStorage.getItem("userEmail") || "";
        var name  = sessionStorage.getItem("userName")  || email.split("@")[0] || "Me";
        var initial = name.charAt(0).toUpperCase();

        // Replace the Sign In link with an avatar linking to profile
        signinLink.outerHTML =
            "<a href='profile.html' class='avatar-btn' title='" + name + "'>" +
            initial +
            "</a>";
    }
});
