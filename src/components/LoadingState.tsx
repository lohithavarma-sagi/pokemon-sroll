interface LoadingStateProps {
  label?: string;
  fullScreen?: boolean;
}

export default function LoadingState({ label = "Loading…", fullScreen }: LoadingStateProps) {
  const content = (
    <div className="state-block" role="status" aria-live="polite">
      <div className="loader" aria-hidden="true" />
      <p className="text-muted">{label}</p>
    </div>
  );
  return fullScreen ? <div className="state-screen">{content}</div> : content;
}
