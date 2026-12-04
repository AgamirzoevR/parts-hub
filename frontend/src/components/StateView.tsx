import { Link } from "react-router-dom";
import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  text?: string;
  action?: ReactNode;
}

export default function EmptyState({ title, text, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <p className="empty-state-icon" aria-hidden="true">
        🧰
      </p>
      <h2>{title}</h2>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="empty-state">
      <p className="empty-state-icon" aria-hidden="true">
        ⚠️
      </p>
      <h2>Не удалось загрузить данные</h2>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="button button--primary" onClick={onRetry}>
          Попробовать снова
        </button>
      )}
      <Link to="/" className="text-link">
        Вернуться в каталог
      </Link>
    </div>
  );
}
