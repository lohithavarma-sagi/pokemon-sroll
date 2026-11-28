import { RotateCw, TriangleAlert } from "lucide-react";
import GameButton from "./GameButton";

interface ErrorStateProps {
  title: string;
  message: string;
  onRetry?: () => void;
  retrying?: boolean;
  fullScreen?: boolean;
}

export default function ErrorState({ title, message, onRetry, retrying, fullScreen }: ErrorStateProps) {
  const content = (
    <div className="state-block" role="alert">
      <div className="state-block__icon state-block__icon--error" aria-hidden="true">
        <TriangleAlert size={26} />
      </div>
      <h2 className="state-block__title">{title}</h2>
      <p className="state-block__message">{message}</p>
      {onRetry && (
        <GameButton variant="primary" icon={<RotateCw size={16} />} onClick={onRetry} loading={retrying}>
          Try again
        </GameButton>
      )}
    </div>
  );
  return fullScreen ? <div className="state-screen">{content}</div> : content;
}
