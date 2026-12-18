export default function ResourceState({ resource, children, className = 'kd-state' }) {
  if (resource.loading) return <p className={className} role="status">데이터를 불러오는 중이에요…</p>;
  if (resource.error) return (
    <div className={className} role="alert">
      <p>{resource.error}</p>
      <button className="kd-button secondary" onClick={resource.reload}>다시 시도</button>
    </div>
  );
  return children;
}
