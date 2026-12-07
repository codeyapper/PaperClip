import { formatFullName } from "../utils/text.js";

// Login and signup both use <form class="login-form">.
// There is no real authentication yet: this only remembers a display name and opens the app.
const authForm = document.querySelector(".login-form");

authForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const fullNameInput = document.getElementById("fullname"); // exists on signup only
  const emailInput = authForm.querySelector('input[type="email"]');

  let enteredName = fullNameInput ? fullNameInput.value.trim() : "";
  if (!enteredName && emailInput && emailInput.value.includes("@")) {
    enteredName = emailInput.value.trim().split("@")[0];
  }
  const cleanName = formatFullName(enteredName);
  if (cleanName) localStorage.setItem("paperclipFullName", cleanName);

  document.body.style.transition = "opacity 0.25s ease";
  document.body.style.opacity = "0";
  setTimeout(() => {
    window.location.href = "app.html#home";
  }, 250);
});
