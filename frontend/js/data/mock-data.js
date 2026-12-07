const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString();

export const defaultState = {
  user: {
    id: "u1",
    name: "Eman fatima",
    email: "Eman.fatima@university.edu",
    department: "Computer Science",
    semester: "6th Semester",
    bio: "Full-stack student developer focused on clean UI systems and database design.",
    skills: ["HTML", "CSS", "JavaScript", "SQL", "Java"],
    interests: ["Web Engineering", "UI/UX", "AI Tools"]
  },
  projects: [
    {
      id: 1,
      title: "PaperClip Redesign",
      field: "UI and UX",
      description: "A unified student project-collaboration workspace with frosted-glass design tokens.",
      skillsNeeded: ["HTML", "CSS", "JavaScript"],
      teamSize: 3,
      ownerId: "u1",
      ownerName: "Iman Khan",
      status: "progress",
      statusLabel: "In progress",
      tone: "lilac",
      members: [
        { id: "u1", name: "Eman Fatima", initials: "EF", role: "Lead", skills: ["HTML", "CSS", "JavaScript"] },
        { id: "u2", name: "Ali Raza", initials: "AR", role: "Member", skills: ["Node.js", "SQL"] }
      ],
      due: inDays(13)
    },
    {
      id: 2,
      title: "Web Lab Portal",
      field: "Development",
      description: "Semester project management and lab submission tracker for 6th-semester courses.",
      skillsNeeded: ["JavaScript", "Node.js", "PostgreSQL"],
      teamSize: 4,
      ownerId: "u1",
      ownerName: "Eman fatima",
      status: "planning",
      statusLabel: "Planning",
      tone: "sky",
      members: [
        { id: "u1", name: "Eman fatima", initials: "EF", role: "Lead", skills: ["HTML", "CSS", "JavaScript"] }
      ],
      due: inDays(18)
    },
    {
      id: 3,
      title: "Smart Attendance System",
      field: "AI & Vision",
      description: "Facial recognition classroom attendance tracker with automated CSV export.",
      skillsNeeded: ["Python", "OpenCV", "HTML/CSS"],
      teamSize: 4,
      ownerId: "u3",
      ownerName: "Sara Ahmed",
      status: "ontrack",
      statusLabel: "On track",
      tone: "mint",
      members: [
        { id: "u3", name: "Sara Ahmed", initials: "SA", role: "Lead", skills: ["Python", "OpenCV"] },
        { id: "u4", name: "Muhammad Hamza", initials: "MH", role: "Member", skills: ["Flask", "SQL"] }
      ],
      due: inDays(22)
    }
  ],
  joinRequests: [
    {
      id: 101,
      projectId: 2,
      projectTitle: "Web Lab Portal",
      applicantId: "u5",
      applicantName: "Zainab Tariq",
      applicantSkills: ["React", "CSS", "Figma"],
      note: "I can handle the frontend components and wireframes!",
      status: "pending"
    }
  ],
  tasks: [
    { id: 1, projectId: 1, title: "Finish web project UI", assignee: "Eman fatima", status: "progress", due: "Today", done: false },
    { id: 2, projectId: 1, title: "Review project requirements", assignee: "Ali Raza", status: "pending", due: "Tomorrow", done: false },
    { id: 3, projectId: 2, title: "Design database schema", assignee: "Eman fatima", status: "pending", due: "In 3 days", done: false },
    { id: 4, projectId: 1, title: "Prepare team presentation", assignee: "Eman fatima", status: "completed", due: "Yesterday", done: true }
  ],
  deadlines: [
    { id: 1, title: "Team presentation", project: "Web Lab Portal", due: inDays(2), bar: "var(--pink)" },
    { id: 2, title: "Web Lab final submission", project: "PaperClip Redesign", due: inDays(13), bar: "var(--blue)" },
    { id: 3, title: "Final term exams", project: "Smart Attendance System", due: inDays(22), bar: "var(--mint)" }
  ],
  activity: [
    { id: 1, text: "Completed 'Prepare team presentation' in PaperClip Redesign", time: "2 hours ago" },
    { id: 2, text: "Zainab Tariq requested to join Web Lab Portal", time: "5 hours ago" },
    { id: 3, text: "Created project 'Web Lab Portal'", time: "1 day ago" }
  ]
};