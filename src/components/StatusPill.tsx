interface StatusPillProps {
  status: string;
}

export function StatusPill({ status }: StatusPillProps) {
  let colorClass = 'pill-success';
  
  if (status === 'Fully Covered' || status === 'Completed') {
    colorClass = 'pill-success';
  } else if (status === 'Partial' || status === 'Minor Shortfall') {
    colorClass = 'pill-warning';
  } else if (status === 'Shortfall' || status === 'Critical') {
    colorClass = 'pill-danger';
  }

  return (
    <span className={`pill ${colorClass}`}>
      {status}
    </span>
  );
}
