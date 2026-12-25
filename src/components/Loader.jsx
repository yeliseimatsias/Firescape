export default function Loader({ label }) {
  return (
    <div className="loader-block" role="status" aria-live="polite">
      <div className="loader" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}
