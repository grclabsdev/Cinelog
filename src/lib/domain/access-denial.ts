/** Código do bloqueio que a página /acesso explica. Recusado, revogado e sem pedido recebem a mesma resposta. */
export function accessDenial(status: string | undefined) {
  if (status === "PENDING") return "access_pending";
  if (status === "EXPIRED") return "access_expired";
  return "access_not_granted";
}
