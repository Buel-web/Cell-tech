const CLASSES = {
  Recebido: 'recebido',
  'Em análise': 'analise',
  'Em conserto': 'conserto',
  Pronto: 'pronto',
  Entregue: 'entregue',
};

export default function StatusBadge({ status }) {
  return <span className={`badge badge-${CLASSES[status] || 'recebido'}`}>{status}</span>;
}
