import { formatFullName } from "./utils/text.js";

function goToDashboardWithTransition() {
  document.body.style.transition = "opacity 0.25s ease";
  document.body.style.opacity = "0";
  setTimeout(() => {
    window.location.href = "dashboard.html";
  }, 250);
}

function saveFullUserName(fullName) {
  const cleanFullName = formatFullName(fullName);
  if (!cleanFullName) return;

  localStorage.setItem("paperclipFullName", cleanFullName);
  localStorage.setItem("paperclipCurrentUser", cleanFullName);
  localStorage.setItem("paperclipUserName", cleanFullName);
}

// Both login.html and signup.html use the class "login-form".
const authForm = document.querySelector(".login-form");
authForm.setAttribute("autocomplete", "off");

authForm.addEventListener("submit", (event) => {
  event.preventDefault();

  // The full-name field only exists on signup.html.
  const fullNameInput = document.getElementById("fullname");
  const emailInput = authForm.querySelector('input[type="email"]');

  let enteredName = fullNameInput ? fullNameInput.value.trim() : "";

  if (!enteredName && emailInput && emailInput.value.includes("@")) {
    enteredName = emailInput.value.trim().split("@")[0];
  }

  if (enteredName) {
    saveFullUserName(enteredName);
  }

  goToDashboardWithTransition();
});