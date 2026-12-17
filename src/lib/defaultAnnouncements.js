export const DEFAULT_ANNOUNCEMENTS = [
  {
    id: 1,
    title: 'Admissions open for F.Sc Pre-Medical & Pre-Engineering',
    date: 'AUG 24',
    description: 'Admissions for intermediate pre-medical and pre-engineering sessions have officially begun. Candidates can submit their applications online or visit the campus admission desk with required documents.'
  },
  {
    id: 2,
    title: 'BS Computer Science & BS English admission schedule announced',
    date: 'AUG 20',
    description: 'The schedule for 4-year BS programs in Computer Science and English has been released. Check the academic portal for merit lists, entry test dates, and fee structure details.'
  },
  {
    id: 3,
    title: 'Orientation ceremony for new intermediate batch on Sept 1st',
    date: 'AUG 15',
    description: 'All newly enrolled intermediate students are cordially invited to attend the orientation ceremony in the main college auditorium at 9:00 AM sharp.'
  },
  {
    id: 4,
    title: 'HED KP scholarships application deadline extended to Sept 10',
    date: 'AUG 10',
    description: 'Higher Education Department KP has extended the scholarship application deadline. Students are advised to submit their verified documents to the scholarship cell before the closing date.'
  }
];

export const DEFAULT_ANNOUNCEMENT_REVIEW_METADATA = DEFAULT_ANNOUNCEMENTS.map(({ id, title, date }) => ({
  id,
  title,
  date
}));
