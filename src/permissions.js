// Account administration is narrower than access to sales records.
// This policy is enforced by the private service and reused by both UIs.
const accountPolicy = {
  rolesFor(actor) {
    switch (actor?.role) {
      case 'Admin':
        return ['Employee', 'Team lead', 'Executive', 'Admin']
      case 'Executive':
        return ['Employee', 'Team lead']
      case 'Team lead':
        return actor.team ? ['Employee'] : []
      default:
        return []
    }
  },
  canCreate(actor, role, team) {
    return (
      this.rolesFor(actor).includes(role) &&
      (actor.role !== 'Team lead' || actor.team === team)
    )
  },
  manages(actor, target) {
    if (!target || target.state === 'deleted' || target.id === actor.id)
      return false
    if (target.state === 'pending') return actor.role === 'Admin'
    return this.canCreate(actor, target.role, target.team)
  },
  allows(actor, action, target) {
    if (!this.manages(actor, target)) return false
    if (action === 'delete') return actor.role === 'Admin'
    if (action === 'approve') return target.state === 'pending'
    if (action === 'restore') return target.state === 'suspended'
    return (
      target.state === 'active' &&
      ['email', 'suspend', 'invite'].includes(action)
    )
  },
}

if (typeof module !== 'undefined') module.exports = accountPolicy
