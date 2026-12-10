const paths = {
  bottle: 'M9 3h6v3H9z M10 6v3h4V6 M8 9h8l3 4v7a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-7z M9 14h6v4H9z',
  sales: 'M5 8h14l1 13H4L5 8z M9 9V6a3 3 0 0 1 6 0v3',
  categories: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  reports: 'M4 3v17h17 M8 16v-4 M13 16V9 M18 16V5',
  expenses: 'M3 7h18v13H3z M6 7l2-3h8l2 3 M15 13h3 M3 11h18',
};

export default function ShopIcon({ name = 'bottle' }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
