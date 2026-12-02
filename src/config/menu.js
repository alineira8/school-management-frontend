const ALL = ['ADMIN', 'TEACHER', 'STUDENT', 'PARENT', 'ACCOUNTANT']

// one line per menu item: where it goes, its name, and which roles see it
export const MENU = [
  { to: '/', label: 'Dashboard', roles: ALL },

  { to: '/users', label: 'Users', roles: ['ADMIN'] },
  { to: '/students', label: 'Students', roles: ['ADMIN', 'TEACHER'] },
  { to: '/classes', label: 'Classes', roles: ['ADMIN', 'TEACHER'] },
  { to: '/attendance', label: 'Attendance', roles: ['ADMIN', 'TEACHER'] },
  { to: '/grades', label: 'Grades', roles: ['ADMIN', 'TEACHER'] },

  { to: '/my-results', label: 'Report card', roles: ['STUDENT', 'PARENT'] },
  { to: '/my-attendance', label: 'Attendance', roles: ['STUDENT', 'PARENT'] },
  { to: '/my-fees', label: 'Fees', roles: ['STUDENT', 'PARENT'] },

  { to: '/fees', label: 'Fees', roles: ['ADMIN', 'ACCOUNTANT'] },

  { to: '/timetable', label: 'Timetable', roles: ALL },
  { to: '/announcements', label: 'Announcements', roles: ALL },
]