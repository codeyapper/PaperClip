import { request } from "./http.js";

export const getActivity = () => request("/activity");
export const getDeadlines = async () => (await request("/deadlines")).map((d) => ({ ...d, due: new Date(d.due) }));
export const requestBlueprint = (prompt) => request("/assistant/blueprint", { method: "POST", body: { prompt } });

// Kept only so old imports do not break. Real data must never be wiped from the browser.
export function resetDemoData() {}
