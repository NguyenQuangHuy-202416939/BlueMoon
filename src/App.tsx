export function App() {
  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-xl bg-white p-6 shadow-sm border border-slate-200 text-center">
        <h1 className="text-2xl font-semibold text-slate-900">BlueMoon Frontend</h1>
        <p className="mt-2 text-sm text-slate-600">
          React + Vite + Tailwind CSS + Axios đã sẵn sàng kết nối tới{' '}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-800">
            {import.meta.env.VITE_API_BASE_URL}
          </code>
        </p>
      </div>
    </main>
  );
}

export default App;
