
import { formatFullName } from "../utils/text.js";
import { register, login } from "../services/authApi.js";

const authForm = document.querySelector(".login-form");

if (authForm) {
  authForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const fullNameInput = document.getElementById("fullname");
    const emailInput = authForm.querySelector('input[type="email"]');
    const passwordInput = authForm.querySelector('input[type="password"]');

    const isSignup = Boolean(fullNameInput);

    const name = fullNameInput
      ? formatFullName(fullNameInput.value.trim())
      : "";

    const email = emailInput?.value.trim() || "";
    const password = passwordInput?.value || "";

    let errorMessage = authForm.querySelector(".auth-error");

    if (!errorMessage) {
      errorMessage = document.createElement("p");
      errorMessage.className = "auth-error";
      errorMessage.style.color = "#c0392b";
      errorMessage.style.fontSize = "14px";
      errorMessage.style.marginTop = "10px";
      authForm.appendChild(errorMessage);
    }

    errorMessage.textContent = "";

    const submitButton = authForm.querySelector('button[type="submit"]');
    if (submitButton) submitButton.disabled = true;

    try {
      const user = isSignup
        ? await register({ name, email, password })
        : await login({ email, password });

      if (user?.name) {
        localStorage.setItem("paperclipFullName", user.name);
      }

      document.body.style.transition = "opacity 0.25s ease";
      document.body.style.opacity = "0";

      setTimeout(() => {
        window.location.href = "app.html#home";
      }, 250);

    } catch (error) {
      errorMessage.textContent =
        error.message || "Something went wrong. Please try again.";

      if (submitButton) submitButton.disabled = false;
    }
  });
}
