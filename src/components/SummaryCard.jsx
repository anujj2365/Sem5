export default function SummaryCard({ summary }) {
  return (
    <div className="bg-white rounded-lg shadow p-4">
      <h3 className="font-semibold mb-2">Summary</h3>
      <p className="text-sm text-gray-800 whitespace-pre-wrap">{summary}</p>
    </div>
  );
}


