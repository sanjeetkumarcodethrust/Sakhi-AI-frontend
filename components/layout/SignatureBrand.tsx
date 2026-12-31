export function SignatureBrand() {
  return (
    <span className="signature-brand" aria-label="Sakhi AI">
      <svg aria-hidden="true" width="36" height="36" viewBox="0 0 44 44">
        {Array.from({length: 9}, (_, i) => (
          <ellipse key={i} fill="#e65338" cx="22" cy="12" rx="5" ry="11" transform={`rotate(${i * 40} 22 22)`} />
        ))}
        <circle cx="22" cy="22" r="5" fill="#ffcf73" />
      </svg>
      sakhi
    </span>
  );
}
