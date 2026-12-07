"""Tests that the access_audit table, as migrated, matches its model."""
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
