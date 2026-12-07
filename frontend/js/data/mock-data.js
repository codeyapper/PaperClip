// TEMPORARY SAMPLE DATA. Not real students. Replaced by database records in the backend phase.
const inDays = (n) => new Date(Date.now() + n * 86400000);

export const user = { name: "Iman Khan" };

export const projects = [
  { id: 1, title: "PaperClip redesign", field: "UI and UX", status: "progress", statusLabel: "In progress", tone: "lilac", progress: 68, members: ["IK", "AR"], due: inDays(13) },
  { id: 2, title: "Web Lab project", field: "Development", status: "planning", statusLabel: "Planning", tone: "sky", progress: 25, members: ["IK"], due: inDays(13) },
  { id: 3, title: "Study planner app", field: "Mobile", status: "ontrack", statusLabel: "On track", tone: "mint", progress: 52, members: ["SA", "MH"], due: inDays(22) },
];

export const tasks = [
  { id: 1, title: "Finish web project UI", due: "Today", done: false },
  { id: 2, title: "Review project requirements", due: "Tomorrow", done: false },
  { id: 3, title: "Meet with your team", due: "In 3 days", done: false },
  { id: 4, title: "Prepare team presentation", due: "Yesterday", done: true },
];

export const deadlines = [
  { id: 1, title: "Team presentation", project: "Web Lab project", due: inDays(2), bar: "var(--pink)" },
  { id: 2, title: "Web Lab final submission", project: "PaperClip redesign", due: inDays(13), bar: "var(--blue)" },
  { id: 3, title: "Final term exams", project: "Study planner app", due: inDays(22), bar: "var(--mint)" },
];
