const VARIANTS = {
  primary:
    'bg-gradient-to-b from-brand-600 to-brand-800 text-white shadow-sm shadow-brand-900/20 hover:from-brand-700 hover:to-brand-900 focus-visible:ring-brand-500',
  secondary:
    'bg-white text-brand-900 border border-[#dcc6ba] hover:bg-brand-50 hover:border-brand-200 focus-visible:ring-brand-500',
  danger: 'bg-red-700 text-white shadow-sm hover:bg-red-800 focus-visible:ring-red-500',
  ghost: 'bg-transparent text-brand-800 hover:bg-brand-50 focus-visible:ring-brand-500',
};

/**
 * @param {import('react').ButtonHTMLAttributes<HTMLButtonElement> & {
 *   variant?: keyof typeof VARIANTS
 * }} props
 */
export default function Button({ variant = 'primary', className = '', type = 'button', ...rest }) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-base font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...rest}
    />
  );
}
