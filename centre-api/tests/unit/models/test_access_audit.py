"""Tests that the access_audit table, as migrated, matches its model."""
from datetime import datetime

from centre_api.models.access_audit import AccessAudit
from centre_api.models.access_requests import AccessRequests
from centre_api.models.applications import Application


def test_audit_row_saves_and_links_to_its_request(session):
    """An approval's row saves every column and links to the request it approved."""
    app = Application(title='Audit App', name='access_audit_test_app', description='Test',
                      launch_url='https://test.com', is_active=True)
    session.add(app)
    session.commit()
    access_request = AccessRequests(app_id=app.id, user_auth_guid='guid-1')
    session.add(access_request)
    session.commit()

    session.add(AccessAudit(actor='admin@idir', action='APPROVE', target_user='bob@idir',
                            app_name='access_audit_test_app', group_path='TRACK/USER',
                            access_request_id=access_request.id, succeeded=True))
    session.commit()

    saved = AccessAudit.query.filter_by(access_request_id=access_request.id).one()
    assert (saved.actor, saved.action, saved.target_user, saved.succeeded) == (
        'admin@idir', 'APPROVE', 'bob@idir', True)
    assert saved.created_date is not None


def test_rows_come_newest_first_and_filter_by_app(session):
    """An app filter leaves out other apps and account updates, which have no app."""
    def row(app_name, created_date):
        return AccessAudit(actor='admin@idir', action='GRANT', target_user='bob@idir', app_name=app_name,
                           succeeded=True, created_date=created_date)
    older = row('access_audit_app_a', datetime(2026, 1, 1))
    newer = row('access_audit_app_a', datetime(2026, 2, 1, 9, 30))
    other_app = row('access_audit_app_b', datetime(2026, 3, 1))
    account = row(None, datetime(2026, 3, 1))
    session.add_all([older, newer, other_app, account])
    session.commit()

    assert [r.id for r in AccessAudit.get_all(['access_audit_app_a'])] == [newer.id, older.id]
    assert {other_app.id, account.id} <= {r.id for r in AccessAudit.get_all()}
    assert newer.to_dict()['created_date'] == '2026-02-01T09:30:00'
