"""Enums for the access audit."""
from enum import Enum


class AccessAuditAction(Enum):
    """What an admin did to a user's access through Centre."""

    APPROVE = 'APPROVE'  # granted a role for an access request
    DENY = 'DENY'
    GRANT = 'GRANT'  # granted a role without a request
    REVOKE = 'REVOKE'
    UPDATE_USER = 'UPDATE_USER'  # enabled, disabled or renamed the account
