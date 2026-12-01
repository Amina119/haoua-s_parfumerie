export default function FullScreenLoader({ label = 'Chargement…' }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50" role="status">
      <div className="flex flex-col items-center gap-4">
        <span
          aria-hidden="true"
          className="h-10 w-10 animate-spin rounded-full border-4 border-brand-200 border-t-brand-700"
        />
        <p className="text-lg text-gray-800">{label}</p>
      </div>
    </div>
  );
}
