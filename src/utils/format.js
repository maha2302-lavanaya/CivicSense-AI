export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelativeTime(dateStr) {
  if (!dateStr) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return formatDate(dateStr);
}

export function formatHours(hours) {
  const h = Number(hours || 0);
  if (h <= 0) return '—';
  if (h < 24) return `${h}h`;
  const days = Math.floor(h / 24);
  const rem = h % 24;
  return rem > 0 ? `${days}d ${rem}h` : `${days}d`;
}

export function exportComplaintsToCsv(complaints = [], filename = 'civicsense-complaints.csv') {
  const headers = [
    'Ticket ID',
    'Title',
    'Category',
    'Priority',
    'AI Score',
    'Status',
    'State',
    'City',
    'Locality',
    'Department',
    'Assigned Officer',
    'AI Mode',
    'Created At',
    'Resolved At',
  ];
  const escape = (val) => {
    const str = val == null ? '' : String(val);
    return `"${str.replaceAll('"', '""')}"`;
  };
  const rows = complaints.map((c) => [
    c.ticketCode,
    c.title,
    c.category,
    c.priority,
    c.aiPriorityScore,
    c.status,
    c.state,
    c.city,
    c.locality || '',
    c.departmentName || '',
    c.assignedOfficer || '',
    c.aiModeLabel || c.aiProvider,
    formatDate(c.createdAt),
    formatDate(c.resolvedAt),
  ]);
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
