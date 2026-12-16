export const COLLEGE_NAME = 'Captain Ashfaq Shaheed Degree College, Tank';

export const formatMeritListDate = (date) => {
  if (!date) return 'Date not specified';
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString('en-PK', { year: 'numeric', month: 'short', day: 'numeric' });
};

export const formatMeritListRound = (round) => {
  const number = Number(round);
  const suffix = number === 1 ? 'st' : number === 2 ? 'nd' : number === 3 ? 'rd' : 'th';
  return `${number}${suffix} Merit List`;
};
