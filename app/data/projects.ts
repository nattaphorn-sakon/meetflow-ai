export const projects = [
  {
    id: 1,
    title: "Q4 Product Launch",
    description:
      "Launch the new product features for Q4 including mobile app redesign and API improvements.",
    status: "In Progress" as const,
    progress: 65,
    tasks: 24,
    dueDate: "Jul 15",
    startDate: "Jun 1",
    workspaceId: "ws-1",
    workspaceName: "Acme Corp",
    taskSummary: {
  todo: 3,
  inProgress: 6,
  completed: 15,
},

    members: [
      {
        name: "Sarah Johnson",
        role: "Project Lead",
        initials: "SJ",
        color: "bg-blue-600",
      },
      {
        name: "Mike Chen",
        role: "Developer",
        initials: "MC",
        color: "bg-purple-500",
      },
      {
        name: "Emma Wilson",
        role: "Designer",
        initials: "EW",
        color: "bg-green-500",
      },
    ],

    recentTasks: [
      {
        title: "Design Homepage",
        assignee: "Sarah Johnson",
        status: "Completed",
      },
      {
        title: "API Integration",
        assignee: "Mike Chen",
        status: "In Progress",
      },
      {
        title: "Testing & QA",
        assignee: "Emma Wilson",
        status: "To Do",
      },
    ],

    meetings: [
      {
        title: "Sprint Planning",
        time: "Jul 7 • 60 min",
      },
      {
        title: "Design Review",
        time: "Jul 9 • 30 min",
      },
    ],
  },

  {
    id: 2,
    title: "Mobile App",
    description:
      "Build the new MeetFlow mobile application with real-time collaboration.",
    status: "Planning" as const,
    progress: 30,
    tasks: 18,
    dueDate: "Aug 10",
    startDate: "Jul 1",
    workspaceId: "ws-1",
    workspaceName: "Acme Corp",
    taskSummary: {
  todo: 8,
  inProgress: 5,
  completed: 5,
},

    members: [
      {
        name: "Alex Brown",
        role: "Project Manager",
        initials: "AB",
        color: "bg-blue-600",
      },
      {
        name: "Lisa Kim",
        role: "UI Designer",
        initials: "LK",
        color: "bg-pink-500",
      },
      {
        name: "John Park",
        role: "Frontend",
        initials: "JP",
        color: "bg-green-500",
      },
    ],

    recentTasks: [
      {
        title: "Create Wireframe",
        assignee: "Lisa Kim",
        status: "Completed",
      },
      {
        title: "Setup Navigation",
        assignee: "John Park",
        status: "In Progress",
      },
    ],

    meetings: [
      {
        title: "Kickoff Meeting",
        time: "Aug 2 • 45 min",
      },
    ],
  },

  {
    id: 3,
    title: "AI Meeting",
    description:
      "Develop AI meeting summaries and automatic task generation.",
    status: "Completed" as const,
    progress: 100,
    tasks: 42,
    dueDate: "Jun 28",
    startDate: "Apr 1",
    workspaceId: "ws-1",
    workspaceName: "Acme Corp",
    taskSummary: {
  todo: 0,
  inProgress: 0,
  completed: 42,
},

    members: [
      {
        name: "David Lee",
        role: "AI Engineer",
        initials: "DL",
        color: "bg-indigo-600",
      },
      {
        name: "Emily Wang",
        role: "Backend",
        initials: "EW",
        color: "bg-green-500",
      },
    ],

    recentTasks: [
      {
        title: "Whisper Integration",
        assignee: "David Lee",
        status: "Completed",
      },
      {
        title: "Deploy API",
        assignee: "Emily Wang",
        status: "Completed",
      },
    ],

    meetings: [
      {
        title: "AI Review",
        time: "Jun 25 • 30 min",
      },
    ],
  },
];