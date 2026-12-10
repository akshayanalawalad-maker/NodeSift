
"use strict";

// =====================================
// NODESIFT SPLASH SCREEN
// =====================================

window.addEventListener("load", () => {
    const splash = document.getElementById("splash-screen");

    if (!splash) return;

    setTimeout(() => {
        splash.classList.add("hide");

        setTimeout(() => {
            splash.remove();
        }, 800);

    }, 2500);
});


// =====================================
// LOGIN, REGISTRATION AND SESSION MANAGEMENT
// =====================================

document.addEventListener("DOMContentLoaded", () => {

    const loginForm = document.getElementById("login-form");
    const usernameInput = document.getElementById("username");
    const passwordInput = document.getElementById("password");
    const loginMessage = document.getElementById("login-message");
    const togglePassword = document.getElementById("toggle-password");

    const panels = [
        "login-panel",
        "register-panel",
        "email-otp-panel",
        "phone-otp-panel"
    ];

    function showAuthPanel(panelId) {
        panels.forEach(id => {
            const panel = document.getElementById(id);

            if (panel) {
                panel.hidden = id !== panelId;
            }
        });
    }

    document.getElementById("show-register")?.addEventListener("click", () => {
        showAuthPanel("register-panel");
    });

    document.getElementById("show-login")?.addEventListener("click", () => {
        showAuthPanel("login-panel");
    });


    // Toggle password visibility
    togglePassword?.addEventListener("click", () => {

        const isPassword = passwordInput.type === "password";

        passwordInput.type = isPassword ? "text" : "password";

        togglePassword.textContent = isPassword ? "Hide" : "Show";

    });


    // Check existing login session
    async function checkSession() {

        try {

            const response = await fetch("/api/auth/status", {
                credentials: "same-origin"
            });

            if (!response.ok) {
                throw new Error("Session check failed");
            }

            const data = await response.json();

            if (data.authenticated) {

                document.body.classList.add("logged-in");

                const usernameDisplay =
                    document.getElementById("logged-in-username");

                if (usernameDisplay) {
                    usernameDisplay.textContent =
                        data.display_name || data.username || "User";
                }

                const avatar = document.querySelector(".user-avatar");

                if (avatar) {
                    avatar.textContent = data.avatar || "👤";
                }

            } else {

                document.body.classList.remove("logged-in");

            }

        } catch (error) {

            console.error("Session error:", error);

            if (loginMessage) {
                loginMessage.textContent =
                    "Unable to connect to NodeSift server.";
            }

        }

    }

    checkSession();


    // =====================================
    // LOGIN
    // =====================================

    loginForm?.addEventListener("submit", async event => {

        event.preventDefault();

        const identifier = usernameInput.value.trim();
        const password = passwordInput.value;

        loginMessage.textContent = "Signing in...";
        loginMessage.style.color = "";

        try {

            const response = await fetch("/api/auth/login", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                credentials: "same-origin",

                body: JSON.stringify({
                    identifier,
                    password
                })

            });

            const data = await response.json();

            if (!response.ok) {

                loginMessage.textContent =
                    data.error || "Login failed. Try again.";

                return;

            }

            loginMessage.style.color = "#58d69a";

            loginMessage.textContent =
                "Login successful! Opening NodeSift...";

            setTimeout(() => {
                window.location.reload();
            }, 500);

        } catch (error) {

            console.error("Login error:", error);

            loginMessage.textContent =
                "Cannot connect to server. Please try again.";

        }

    });


    // =====================================
    // CREATE ACCOUNT / REGISTRATION
    // =====================================

    const registerForm = document.getElementById("register-form");

    registerForm?.addEventListener("submit", async event => {

        event.preventDefault();

        const message =
            document.getElementById("register-message");

        const password =
            document.getElementById("register-password").value;

        const confirmPassword =
            document.getElementById("register-confirm-password").value;


        if (password !== confirmPassword) {

            message.textContent = "Passwords do not match.";

            return;

        }

        if (password.length < 8) {

            message.textContent =
                "Password must contain at least 8 characters.";

            return;

        }


        const button =
            document.getElementById("register-submit");

        button.disabled = true;

        message.textContent =
            "Creating account and sending email code...";


        try {

            const response = await fetch("/api/auth/register", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                credentials: "same-origin",

                body: JSON.stringify({

                    full_name:
                        document.getElementById("register-name").value.trim(),

                    email:
                        document.getElementById("register-email").value.trim(),

                    phone:
                        document.getElementById("register-phone").value.trim(),

                    password

                })

            });


            const data = await response.json();


            if (!response.ok) {

                message.textContent =
                    data.error || "Unable to create account.";

                return;

            }


            document.getElementById("email-otp-message").textContent =
                data.message;

            showAuthPanel("email-otp-panel");


        } catch (error) {

            console.error("Registration error:", error);

            message.textContent =
                "Cannot connect to server. Please try again.";

        } finally {

            button.disabled = false;

        }

    });


    // =====================================
    // EMAIL OTP VERIFICATION
    // =====================================

    document.getElementById("email-otp-form")?.addEventListener(
        "submit",
        async event => {

            event.preventDefault();

            const message =
                document.getElementById("email-otp-message");

            message.textContent =
                "Verifying email and sending SMS code...";


            try {

                const response = await fetch("/api/auth/verify-email", {

                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    credentials: "same-origin",

                    body: JSON.stringify({

                        code:
                            document.getElementById("email-otp").value.trim()

                    })

                });


                const data = await response.json();


                if (!response.ok) {

                    message.textContent =
                        data.error || "Email verification failed.";

                    if (
                        data.email_verified &&
                        data.next_step === "send_phone_otp"
                    ) {

                        document.getElementById("phone-otp-message").textContent =
                            data.error +
                            " Once SMS delivery is configured, click Resend SMS code.";

                        showAuthPanel("phone-otp-panel");

                    }

                    return;

                }


                document.getElementById("phone-otp-message").textContent =
                    data.message;

                showAuthPanel("phone-otp-panel");


            } catch (error) {

                console.error("Email OTP error:", error);

                message.textContent =
                    "Cannot connect to server. Please try again.";

            }

        }
    );


    // =====================================
    // RESEND PHONE OTP
    // =====================================

    document.getElementById("resend-phone-otp")?.addEventListener(
        "click",
        async () => {

            const message =
                document.getElementById("phone-otp-message");

            message.textContent =
                "Requesting a new SMS code...";


            try {

                const response = await fetch(
                    "/api/auth/resend-phone-otp",
                    {
                        method: "POST",
                        credentials: "same-origin"
                    }
                );


                const data = await response.json();

                message.textContent =
                    data.message ||
                    data.error ||
                    "Unable to resend code.";


            } catch (error) {

                console.error("SMS resend error:", error);

                message.textContent =
                    "Cannot connect to server.";

            }

        }
    );


    // =====================================
    // PHONE OTP VERIFICATION
    // =====================================

    document.getElementById("phone-otp-form")?.addEventListener(
        "submit",
        async event => {

            event.preventDefault();

            const message =
                document.getElementById("phone-otp-message");

            message.textContent = "Verifying phone...";


            try {

                const response = await fetch("/api/auth/verify-phone", {

                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    credentials: "same-origin",

                    body: JSON.stringify({

                        code:
                            document.getElementById("phone-otp").value.trim()

                    })

                });


                const data = await response.json();


                if (!response.ok) {

                    message.textContent =
                        data.error || "Phone verification failed.";

                    return;

                }


                message.style.color = "#58d69a";

                message.textContent =
                    "Account verified! Opening NodeSift...";


                setTimeout(() => {
                    window.location.reload();
                }, 700);


            } catch (error) {

                console.error("Phone OTP error:", error);

                message.textContent =
                    "Cannot connect to server. Please try again.";

            }

        }
    );

});


// =====================================
// NODESIFT LOGOUT
// =====================================

document.addEventListener("DOMContentLoaded", () => {

    document.addEventListener("click", async event => {

        const target = event.target;

        if (
            !(target instanceof Element) ||
            !target.closest("#logout-button")
        ) {
            return;
        }


        const confirmLogout = confirm(
            "Are you sure you want to logout?"
        );

        if (!confirmLogout) return;


        try {

            const response = await fetch("/api/auth/logout", {

                method: "POST",

                credentials: "same-origin"

            });


            if (!response.ok) {
                throw new Error("Logout failed");
            }


            document.body.classList.remove("logged-in");

            window.location.reload();


        } catch (error) {

            console.error("Logout error:", error);

            alert("Unable to logout. Please try again.");

        }

    });

});


// =====================================
// NODESIFT CHANGE PASSWORD
// =====================================

document.addEventListener("DOMContentLoaded", () => {

    const closeButton =
        document.getElementById("close-password-modal");

    const modal =
        document.getElementById("password-modal");

    const form =
        document.getElementById("change-password-form");

    const message =
        document.getElementById("password-message");


    // Open popup
    document.addEventListener("click", event => {

        const target = event.target;

        if (
            !(target instanceof Element) ||
            !target.closest("#change-password-button")
        ) {
            return;
        }


        modal.classList.add("active");

        message.textContent = "";

    });


    // Close popup
    closeButton?.addEventListener("click", () => {

        modal.classList.remove("active");

        form.reset();

        message.textContent = "";

    });


    // Close when clicking outside popup
    modal?.addEventListener("click", event => {

        if (event.target === modal) {

            modal.classList.remove("active");

            form.reset();

            message.textContent = "";

        }

    });


    // Submit new password
    form?.addEventListener("submit", async event => {

        event.preventDefault();


        const currentPassword =
            document.getElementById("current-password").value;

        const newPassword =
            document.getElementById("new-password").value;

        const confirmPassword =
            document.getElementById("confirm-password").value;


        if (newPassword !== confirmPassword) {

            message.textContent =
                "New passwords do not match.";

            return;

        }


        if (newPassword.length < 8) {

            message.textContent =
                "Password must contain at least 8 characters.";

            return;

        }


        message.textContent = "Updating password...";


        try {

            const response = await fetch(
                "/api/auth/change-password",
                {

                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    credentials: "same-origin",

                    body: JSON.stringify({

                        current_password: currentPassword,

                        new_password: newPassword

                    })

                }
            );


            const data = await response.json();


            if (!response.ok) {

                message.textContent =
                    data.error || "Unable to update password.";

                return;

            }


            message.style.color = "#58d69a";

            message.textContent =
                "Password changed successfully!";


            form.reset();


            setTimeout(() => {

                modal.classList.remove("active");

                message.textContent = "";

                message.style.color = "";

            }, 1800);


        } catch (error) {

            console.error("Password update error:", error);

            message.textContent =
                "Cannot connect to NodeSift server.";

        }

    });

});


// =====================================
// NODESIFT PROFILE CUSTOMIZATION
// =====================================

document.addEventListener("DOMContentLoaded", () => {

    document.addEventListener("click", async event => {

        const target = event.target;


        if (
            !(target instanceof Element) ||
            !target.closest("#save-profile-button")
        ) {
            return;
        }


        const button =
            document.getElementById("save-profile-button");

        const displayName =
            document.getElementById("profile-display-name");

        const avatar =
            document.getElementById("profile-avatar");

        const message =
            document.getElementById("profile-save-message");


        if (!displayName || !avatar || !message) return;


        const name = displayName.value.trim();


        if (!name) {

            message.textContent =
                "Please enter a display name.";

            return;

        }


        button.disabled = true;

        button.textContent = "Saving...";

        message.textContent = "";


        try {

            const response = await fetch("/api/auth/profile", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                credentials: "same-origin",

                body: JSON.stringify({

                    display_name: name,

                    avatar: avatar.value

                })

            });


            const data = await response.json();


            if (!response.ok) {

                throw new Error(
                    data.error || "Could not save profile."
                );

            }


            message.style.color = "#58d69a";

            message.textContent =
                "Profile saved successfully!";


            // Update dashboard profile immediately
            const usernameDisplay =
                document.getElementById("logged-in-username");

            const avatarDisplay =
                document.querySelector(".user-avatar");


            if (usernameDisplay) {

                usernameDisplay.textContent =
                    data.display_name;

            }


            if (avatarDisplay) {

                avatarDisplay.textContent =
                    data.avatar;

            }


            // Update Settings profile card
            const cardName =
                document.getElementById("settings-card-name");

            const cardAvatar =
                document.getElementById("settings-card-avatar");


            if (cardName) {

                cardName.textContent =
                    data.display_name;

            }


            if (cardAvatar) {

                cardAvatar.textContent =
                    data.avatar;

            }


            // Save latest profile locally
            localStorage.setItem(
                "nodesift-display-name",
                data.display_name
            );

            localStorage.setItem(
                "nodesift-avatar",
                data.avatar
            );


        } catch (error) {

            console.error("Profile update error:", error);

            message.style.color = "#ef6464";

            message.textContent = error.message;


        } finally {

            button.disabled = false;

            button.textContent = "Save Profile";

        }

    });

});


// =====================================
// NODESIFT LIVE AVATAR PREVIEW
// =====================================

document.addEventListener("change", event => {

    if (
        event.target instanceof Element &&
        event.target.id === "profile-avatar"
    ) {

        const preview =
            document.getElementById("profile-avatar-preview");


        if (preview) {

            preview.textContent =
                event.target.value;

        }

    }

});
