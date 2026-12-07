"""Record each access change made through Centre, in the access_audit table and the log."""
from contextlib import contextmanager

import requests
from flask import current_app
from sqlalchemy.exc import SQLAlchemyError

from centre_api.enums.access_audit_action import AccessAuditAction
from centre_api.models import db
from centre_api.models.access_audit import AccessAudit
from centre_api.utils.token_info import TokenInfo


class AccessAuditService:
    """Write access audit records for the signed-in admin's changes."""

    @staticmethod
    def actor() -> str:
        """Return the signed-in admin's username, which audit records and updated_by name."""
        return TokenInfo.get_username() or TokenInfo.get_id() or 'unknown'

    @classmethod
    def record(cls, action: AccessAuditAction, target_user: str, session=None, **fields) -> AccessAudit:
        """Record one access change; fields are AccessAudit columns such as app_name and group_path.

        With a session the row joins that transaction, so it commits or rolls back with the change.
        Without one it is committed at once, and a failure is logged rather than raised: EPIC.auth
        has already made the change, so failing the request would hide that it happened.
        """
        entry = AccessAudit(actor=cls.actor(), action=action.value, target_user=target_user,
                            succeeded=fields.pop('succeeded', True), **fields)
        cls._log(entry)
        if session is not None:
            session.add(entry)
            return entry
        try:
            db.session.add(entry)
            db.session.commit()
        except SQLAlchemyError as err:
            db.session.rollback()
            current_app.logger.error('Could not save the access audit record above: %s', err)
        return entry

    @classmethod
    @contextmanager
    def on_failure(cls, action: AccessAuditAction, target_user: str, **fields):
        """Record the change as failed if EPIC.auth raises inside the block, then re-raise."""
        try:
            yield
        except requests.RequestException as err:
            reason = cls._reason(err)
            given = fields.pop('detail', None)
            cls.record(action, target_user, succeeded=False, detail=f'{given}; {reason}' if given else reason, **fields)
            raise

    @staticmethod
    def _reason(err: requests.RequestException) -> str:
        """Describe why EPIC.auth failed, without its internal URL."""
        response = getattr(err, 'response', None)
        if response is not None:
            return f'EPIC.auth returned {response.status_code}'
        return f'EPIC.auth could not be reached: {type(err).__name__}'

    @staticmethod
    def _log(entry: AccessAudit):
        """Log the change, so it shows in the pod logs even if the row can't be saved."""
        log = current_app.logger.info if entry.succeeded else current_app.logger.warning
        log('Access audit: %s %s %s app=%s group=%s request=%s succeeded=%s detail=%s',
            entry.actor, entry.action, entry.target_user, entry.app_name, entry.group_path,
            entry.access_request_id, entry.succeeded, entry.detail)
