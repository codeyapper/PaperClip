// The address of the backend API.
// On your own computer (localhost or 127.0.0.1) the local backend is used automatically.
// On a deployed website LIVE_API is used. Eman replaces the placeholder ONCE, after deploying the backend (PR 6).
const LIVE_API = "https://extremely-cookies-becomes-thy.trycloudflare.com/api";
const onThisComputer = typeof location === "undefined" || ["localhost", "127.0.0.1"].includes(location.hostname);
export const API_BASE = globalThis.PAPERCLIP_API_BASE || (onThisComputer ? "http://localhost:4000/api" : LIVE_API);
