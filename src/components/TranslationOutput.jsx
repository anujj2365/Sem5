export default function TranslationOutput({ original, mr, hi }) {
  return (
    <div className="grid md:grid-cols-3 gap-4">
      <div className="bg-white rounded-lg shadow p-4">
        <h3 className="font-semibold mb-2">Original</h3>
        <pre className="whitespace-pre-wrap text-sm text-gray-800">{original}</pre>
      </div>
      <div className="bg-white rounded-lg shadow p-4">
        <h3 className="font-semibold mb-2">Marathi</h3>
        <pre className="whitespace-pre-wrap text-sm text-gray-800">{mr}</pre>
      </div>
      <div className="bg-white rounded-lg shadow p-4">
        <h3 className="font-semibold mb-2">Hindi</h3>
        <pre className="whitespace-pre-wrap text-sm text-gray-800">{hi}</pre>
      </div>
    </div>
  );
}


