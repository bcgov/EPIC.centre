"""Access audit model: one row per access change made through Centre, never updated or deleted."""
from datetime import datetime

from .db import db


class AccessAudit(db.Model):
    """One access change: who made it, to whom, and whether EPIC.auth applied it."""

    __tablename__ = 'access_audit'

    id = db.Column(db.Integer, primary_key=True)
    created_date = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    actor = db.Column(db.String(100), nullable=False)  # the admin's Keycloak username
    action = db.Column(db.String(20), nullable=False)  # an AccessAuditAction value
    # The Keycloak username, or the requester's id if Keycloak no longer has them
    target_user = db.Column(db.String(100), nullable=False, index=True)
    app_name = db.Column(db.String(50), nullable=True)
    # The role granted, e.g. TRACK/USER; for a revoke, the app's group, which removes every role
    group_path = db.Column(db.String(200), nullable=True)
    access_request_id = db.Column(db.Integer, db.ForeignKey('access_requests.id'), nullable=True, index=True)
    succeeded = db.Column(db.Boolean, nullable=False)
    detail = db.Column(db.Text, nullable=True)  # fields changed, or why EPIC.auth failed

    @classmethod
    def get_all(cls, app_names=None):
        """Return rows newest first; given app_names, only those apps' rows."""
        query = cls.query
        if app_names is not None:
            query = query.filter(cls.app_name.in_(app_names))
        return query.order_by(cls.created_date.desc(), cls.id.desc()).all()

    def to_dict(self):
        """Convert the row to a dictionary; created_date is UTC."""
        return {
            'id': self.id,
            'created_date': self.created_date.isoformat() if self.created_date else None,
            'actor': self.actor,
            'action': self.action,
            'target_user': self.target_user,
            'app_name': self.app_name,
            'group_path': self.group_path,
            'access_request_id': self.access_request_id,
            'succeeded': self.succeeded,
            'detail': self.detail,
        }
