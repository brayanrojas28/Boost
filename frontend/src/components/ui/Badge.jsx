import { SESSION_STATUS, VERIFICATION_STATUS } from "../../utils/format";

export function Badge({ tone = "neutral", children }) {
  return <span className={`ui-badge ui-badge-${tone}`}>{children}</span>;
}

export function SessionStatusBadge({ status }) {
  const info = SESSION_STATUS[status] || { label: status, tone: "neutral" };
  return <Badge tone={info.tone}>{info.label}</Badge>;
}

// "Verificado" badge: only shown when an administrator approved the credential.
export function VerificationBadge({ status, showPending = true }) {
  if (status === "verified") {
    return (
      <Badge tone="success">
        <span aria-hidden="true">✔</span> Verificado
      </Badge>
    );
  }
  if (!showPending) return null;
  const info = VERIFICATION_STATUS[status] || VERIFICATION_STATUS.pending;
  return <Badge tone={info.tone}>{info.label}</Badge>;
}
