import ShopIcon from './ShopIcon';

/**
 * @param {{ title: string, children?: import('react').ReactNode, action?: import('react').ReactNode }} props
 */
export default function EmptyState({ title, children, action }) {
  return (
    <div className="empty-panel flex flex-col items-center justify-center gap-3 px-6 py-10 text-center">
      <span className="brand-seal">
        <ShopIcon />
      </span>
      <p className="text-lg font-semibold text-gray-900">{title}</p>
      {children && <div className="max-w-md text-base text-gray-700">{children}</div>}
      {action}
    </div>
  );
}
