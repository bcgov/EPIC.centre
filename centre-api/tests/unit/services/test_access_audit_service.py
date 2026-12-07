"""Unit tests for AccessAuditService."""
import logging
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import pytest
import requests
from sqlalchemy.exc import OperationalError

from centre_api.enums.access_audit_action import AccessAuditAction
from centre_api.enums.epic_app import EpicAdminGroupsPath, EpicAppName
from centre_api.services.access_audit_service import AccessAuditService


@pytest.fixture
def caller():
    """Patch the signed-in admin's token."""
    with (
        patch('centre_api.services.access_audit_service.TokenInfo.get_username',
              return_value='admin@idir') as mock_username,
        patch('centre_api.services.access_audit_service.TokenInfo.get_id', return_value='admin-id'),
    ):
        yield mock_username


@pytest.fixture
def db_session():
    """Patch the database session a record commits to when it has no transaction to join."""
    with patch('centre_api.services.access_audit_service.db') as mock_db:
        yield mock_db.session


class TestRecord:
    """Writing one audit record."""

    def test_record_joins_the_given_transaction(self, caller, db_session):
        """With a session, the row is added to it and commits or rolls back with the change."""
        session = MagicMock()

        entry = AccessAuditService.record(AccessAuditAction.APPROVE, 'bob@idir', session=session,
                                          app_name='epic_track', group_path='TRACK/USER', access_request_id=7)

        session.add.assert_called_once_with(entry)
        session.commit.assert_not_called()
        db_session.commit.assert_not_called()
        assert (entry.actor, entry.action, entry.target_user, entry.group_path, entry.succeeded) == (
            'admin@idir', 'APPROVE', 'bob@idir', 'TRACK/USER', True)

    def test_record_without_a_transaction_is_committed_at_once(self, caller, db_session):
        """Without a session, the row is committed on its own."""
        entry = AccessAuditService.record(AccessAuditAction.REVOKE, 'bob@idir', app_name='epic_track',
                                          group_path='TRACK')

        db_session.add.assert_called_once_with(entry)
        db_session.commit.assert_called_once()

    def test_failure_to_save_is_logged_not_raised(self, caller, db_session, caplog):
        """EPIC.auth has already made the change, so a failed save mustn't fail the request."""
        db_session.commit.side_effect = OperationalError('INSERT', {}, Exception('database down'))

        AccessAuditService.record(AccessAuditAction.GRANT, 'bob@idir')

        db_session.rollback.assert_called_once()
        assert 'Could not save the access audit record' in caplog.text

    @pytest.mark.parametrize('succeeded, level', [(True, logging.INFO), (False, logging.WARNING)])
    def test_every_change_is_logged_with_the_admin(  # pylint: disable=too-many-arguments
            self, app, caller, db_session, caplog, succeeded, level):
        """The log line carries the record, so it survives even if the row can't be saved."""
        caplog.set_level(logging.INFO, logger=app.logger.name)

        AccessAuditService.record(AccessAuditAction.DENY, 'bob@idir', succeeded=succeeded, app_name='epic_track',
                                  access_request_id=3)

        [line] = [record for record in caplog.records if record.getMessage().startswith('Access audit:')]
        assert line.levelno == level
        assert line.getMessage().startswith(
            f'Access audit: admin@idir DENY bob@idir app=epic_track group=None request=3 succeeded={succeeded}')

    def test_admin_without_a_username_is_recorded_by_id(self, caller, db_session):
        """Admin without a username is recorded by id."""
        caller.return_value = None

        assert AccessAuditService.record(AccessAuditAction.GRANT, 'bob@idir').actor == 'admin-id'


class TestOnFailure:
    """Recording changes EPIC.auth didn't make."""

    def test_epic_auth_error_is_recorded_and_raised(self):
        """Epic auth error is recorded and raised."""
        with patch.object(AccessAuditService, 'record') as mock_record, pytest.raises(requests.HTTPError):
            with AccessAuditService.on_failure(AccessAuditAction.GRANT, 'bob@idir', app_name='epic_track'):
                raise requests.HTTPError(response=SimpleNamespace(status_code=403))

        mock_record.assert_called_once_with(AccessAuditAction.GRANT, 'bob@idir', succeeded=False,
                                            detail='EPIC.auth returned 403', app_name='epic_track')

    def test_success_records_nothing(self):
        """The caller records a success itself, so it can join its own transaction."""
        with patch.object(AccessAuditService, 'record') as mock_record:
            with AccessAuditService.on_failure(AccessAuditAction.GRANT, 'bob@idir'):
                pass

        mock_record.assert_not_called()

    def test_other_errors_are_not_recorded(self):
        """Only EPIC.auth errors mean a change was attempted; anything else passes through."""
        with patch.object(AccessAuditService, 'record') as mock_record, pytest.raises(ValueError):
            with AccessAuditService.on_failure(AccessAuditAction.GRANT, 'bob@idir'):
                raise ValueError('bug')

        mock_record.assert_not_called()


class TestGetAll:
    """Reading the access log."""

    @pytest.fixture
    def rows(self):
        """Patch the table and EPIC.auth's user list; yields the mock of AccessAudit.get_all."""
        row = SimpleNamespace(to_dict=lambda: {'id': 1, 'actor': 'Admin@IDIR', 'target_user': 'gone@idir'})
        with (
            patch('centre_api.services.access_audit_service.AccessAudit.get_all',
                  return_value=[row]) as mock_get_all,
            patch('centre_api.services.access_audit_service.AuthApiService.get_users',
                  return_value=[{'username': 'admin@idir', 'first_name': 'Jane', 'last_name': 'Smith'}]),
        ):
            yield mock_get_all

    @staticmethod
    def _signed_in_with(groups):
        """Patch EPIC.auth's record of the signed-in admin."""
        return patch('centre_api.services.access_audit_service.AuthApiService.get_user_by_username',
                     return_value={'username': 'admin@idir', 'groups': groups})

    def test_dst_admin_reads_every_row(self, caller, rows):
        """A DST admin gets every row, unfiltered."""
        with self._signed_in_with([{'path': EpicAdminGroupsPath.CENTRE.value}]):
            assert [entry['id'] for entry in AccessAuditService.get_all()] == [1]

        rows.assert_called_once_with()

    def test_rows_carry_current_names(self, caller, rows):
        """Each username gets the person's name, matched regardless of case; an unknown one gets none."""
        with self._signed_in_with([{'path': EpicAdminGroupsPath.CENTRE.value}]):
            [entry] = AccessAuditService.get_all()

        assert entry['actor_name'] == 'Jane Smith'
        assert entry['target_user_name'] is None

    def test_log_is_shown_without_names_when_epic_auth_fails(self, caller, rows):
        """If EPIC.auth can't list users, the rows still come back, by username."""
        with (
            self._signed_in_with([{'path': EpicAdminGroupsPath.CENTRE.value}]),
            patch('centre_api.services.access_audit_service.AuthApiService.get_users',
                  side_effect=requests.ConnectionError()),
        ):
            [entry] = AccessAuditService.get_all()

        assert entry['actor'] == 'Admin@IDIR'
        assert entry['actor_name'] is None

    def test_empty_log_skips_the_user_list(self, caller, rows):
        """With no rows to name, EPIC.auth's slow user list isn't fetched."""
        rows.return_value = []
        with (
            self._signed_in_with([{'path': EpicAdminGroupsPath.CENTRE.value}]),
            patch('centre_api.services.access_audit_service.AuthApiService.get_users') as mock_get_users,
        ):
            assert not AccessAuditService.get_all()

        mock_get_users.assert_not_called()

    def test_app_admin_reads_only_their_apps(self, caller, rows):
        """An app admin gets only the apps they administer."""
        with self._signed_in_with([{'path': EpicAdminGroupsPath.TRACK.value}]):
            AccessAuditService.get_all()

        rows.assert_called_once_with([EpicAppName.EPIC_TRACK.value])

    def test_non_admin_is_refused(self, caller, rows):
        """A caller who administers no app is refused before the table is read."""
        with self._signed_in_with([]), pytest.raises(PermissionError):
            AccessAuditService.get_all()

        rows.assert_not_called()
