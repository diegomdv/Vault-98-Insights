export function StatusDot({ status }) {
  const map = { clear: 'bg-green-500', watch: 'bg-yellow-400', warning: 'bg-red-600' }
  const label = { clear: 'Clear', watch: 'Watch', warning: 'Warning' }
  return <span className={`inline-block w-3 h-3 rounded-full ${map[status] || 'bg-gray-400'}`} title={label[status] || 'Unknown'}></span>
}
