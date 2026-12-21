import { request } from "./http.js";

// Send the conversation history to the backend Gemini endpoint.
export function sendChatMessage(messages) {
  return request("/assistant/chat", {
    method: "POST",
    body: { messages },
  });
}