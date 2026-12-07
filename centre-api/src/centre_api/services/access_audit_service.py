"""Record each access change made through Centre, in the access_audit table and the log."""
from contextlib import contextmanager

import requests
from flask import current_app
from sqlalchemy.exc import SQLAlchemyError

from centre_api.enums.access_audit_action import AccessAuditAction
from centre_api.enums.epic_app import EpicAppClientName
from centre_api.models import db
from centre_api.models.access_audit import AccessAudit
from centre_api.services.auth_api_service import AuthApiService
from centre_api.utils.token_info import TokenInfo


class AccessAuditService:
    """Write access audit records for the signed-in admin's changes."""

    @staticmethod
    def actor() -> str:
        """Return the signed-in admin's username, which audit records and updated_by name."""
        return TokenInfo.get_username() or TokenInfo.get_id() or 'unknown'

    @classmethod
    def get_all(cls) -> list[dict]:
        """Return the rows the signed-in admin may see, newest first, with the admin's and user's names.

        DST Admins see every row. App admins see their apps' rows, which leaves out account updates:
        those apply to every app.
        """
        current_user = AuthApiService.get_user_by_username(TokenInfo.get_username())
        if not AuthApiService.is_admin(current_user):
            raise PermissionError('User does not have permission to view the access log.')
        if AuthApiService.is_admin_of_app(current_user, EpicAppClientName.EPIC_CENTRE.value):
            rows = AccessAudit.get_all()
        else:
            rows = AccessAudit.get_all(AuthApiService.get_administered_apps(current_user))
        entries = [row.to_dict() for row in rows]
        names = cls._names() if entries else {}
        for entry in entries:
            entry['actor_name'] = names.get((entry['actor'] or '').lower())
            entry['target_user_name'] = names.get((entry['target_user'] or '').lower())
        return entries

    @staticmethod
    def _names() -> dict:
        """Map each lowercase username to the person's current name, e.g. 'Jane Smith'.

        Rows keep only usernames, which for IDIR are '<guid>@idir'. Without EPIC.auth the log is
        still shown, by username.
        """
        try:
            users = AuthApiService.get_users(include_groups=False)
        except requests.RequestException:
            return {}  # get_users has logged why
        names = {}
        for user in users:
            name = ' '.join(part for part in (user.get('first_name'), user.get('last_name')) if part)
            if user.get('username') and name:
                names[user['username'].lower()] = name
        return names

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
