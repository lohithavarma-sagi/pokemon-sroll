import type { ReactNode } from "react";

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  message: string;
  action?: ReactNode;
}

export default function EmptyState({ icon, title, message, action }: EmptyStateProps) {
  return (
    <div className="state-block">
      <div className="state-block__icon" aria-hidden="true">
        {icon}
      </div>
      <h3 className="state-block__title">{title}</h3>
      <p className="state-block__message">{message}</p>
      {action}
    </div>
  );
}
