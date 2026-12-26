import { Button } from "../atoms/button";

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="error-state">
      <p role="alert">{message}</p>
      <Button onClick={onRetry}>Reintentar</Button>
    </div>
  );
}
