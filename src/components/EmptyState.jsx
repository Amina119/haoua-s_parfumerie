/**
 * @param {{ title: string, children?: import('react').ReactNode, action?: import('react').ReactNode }} props
 */
export default function EmptyState({ title, children, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-gray-300 bg-white px-6 py-12 text-center">
      <p className="text-lg font-semibold text-gray-900">{title}</p>
      {children && <div className="max-w-md text-base text-gray-700">{children}</div>}
      {action}
    </div>
  );
}
