export default function EntityList({ entities }) {
  return (
    <div className="bg-white rounded-lg shadow p-4">
      <h3 className="font-semibold mb-2">Entities</h3>
      <pre className="text-sm text-gray-800 whitespace-pre-wrap">{entities}</pre>
    </div>
  );
}


