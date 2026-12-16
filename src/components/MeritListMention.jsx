import { Link } from 'react-router-dom';

const meritListMentionPattern = /\b(merit\s+lists?)\b/gi;
const isMeritListMention = /^merit\s+lists?$/i;

export default function MeritListMention({ text, linkTabIndex, inverted = false }) {
  const segments = String(text ?? '').split(meritListMentionPattern);
  const linkClassName = inverted
    ? 'font-semibold text-amber-300 underline decoration-amber-300 underline-offset-2 hover:text-amber-200'
    : 'font-semibold text-teal-700 underline decoration-teal-300 underline-offset-2 hover:text-teal-900 dark:text-teal-300 dark:hover:text-teal-200';

  return segments.map((segment, index) => (
    isMeritListMention.test(segment)
      ? (
        <Link
          key={index}
          to="/merit-list"
          tabIndex={linkTabIndex}
          className={linkClassName}
        >
          {segment}
        </Link>
      )
      : segment
  ));
}
