/**
 * P4.05 — Map Action Adapter
 *
 * Delegates deep workflows to existing verified handlers or returns structured
 * `actionUnavailable` when a backend endpoint is not yet implemented/authorized.
 * Never fabricates transactional URLs.
 */

export function createMapActionAdapter({
  navigateToDetail,
  onRsvpEvent,
  onConnectPerson,
  onClaimDeal,
} = {}) {
  return {
    async openFullWorkflow(entity) {
      if (!entity || !navigateToDetail) {
        return { ok: false, status: 'actionUnavailable', reason: 'NAVIGATION_NOT_WIRED' };
      }
      navigateToDetail(entity);
      return { ok: true, status: 'NAVIGATED' };
    },

    async rsvpEvent(entity, mutationId) {
      if (!entity?.id || !onRsvpEvent) {
        return { ok: false, status: 'actionUnavailable', reason: 'EVENT_RSVP_UNAVAILABLE' };
      }
      return onRsvpEvent(entity.id, { mutationId });
    },

    async connectPerson(entity, mutationId) {
      if (!entity?.id || !onConnectPerson) {
        return { ok: false, status: 'actionUnavailable', reason: 'CONNECT_UNAVAILABLE' };
      }
      return onConnectPerson(entity.id, { mutationId });
    },

    async claimDeal(entity, mutationId) {
      if (!entity?.id || !onClaimDeal) {
        return { ok: false, status: 'actionUnavailable', reason: 'DEAL_CLAIM_UNAVAILABLE' };
      }
      return onClaimDeal(entity.id, { mutationId });
    },
  };
}

