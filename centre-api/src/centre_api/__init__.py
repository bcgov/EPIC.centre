"""The App Initiation file.

This module is for the initiation of the flask app.
"""

import logging
import os
from http import HTTPStatus

import secure
from flask import Flask, current_app, g, request
from flask_cors import CORS
from werkzeug.exceptions import HTTPException

from centre_api.auth import jwt
from centre_api.config import get_named_config
from centre_api.extensions import limiter
from centre_api.models import db, ma, migrate
from centre_api.utils.cache import cache
from centre_api.utils.util import allowedorigins


# Security Response headers
csp = (
    secure.ContentSecurityPolicy()
    .default_src("'self'")
    .script_src("'self' 'unsafe-inline'")
    .style_src("'self' 'unsafe-inline'")
    .img_src("'self' data:")
    .object_src("'self'")
    .connect_src("'self'")
)

hsts = secure.StrictTransportSecurity().include_subdomains().preload().max_age(31536000)
referrer = secure.ReferrerPolicy().no_referrer()
cache_value = secure.CacheControl().no_store().max_age(0)
xfo_value = secure.XFrameOptions().deny()
secure_headers = secure.Secure(
    csp=csp,
    hsts=hsts,
    referrer=referrer,
    cache=cache_value,
    xfo=xfo_value
)


def create_app(run_mode=os.getenv('FLASK_ENV', 'production')):
    """Create flask app."""
    from centre_api.resources import API_BLUEPRINT, OPS_BLUEPRINT  # pylint: disable=import-outside-toplevel
    from centre_api.services.auth_api_service import AuthApiService  # pylint: disable=import-outside-toplevel

    # Flask app initialize
    app = Flask(__name__)

    # All configuration are in config file
    app.config.from_object(get_named_config(run_mode))
    # Flask's default WARNING would drop the access audit's log lines
    app.logger.setLevel(logging.INFO)

    # Setup CORS - centralized configuration for all routes
    CORS(
        app,
        origins=allowedorigins(),
        supports_credentials=True,
        allow_headers=['*'],
        methods=['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
    )

    # Setup rate limiter
    limiter.init_app(app)

    # Register blueprints
    app.register_blueprint(API_BLUEPRINT)
    app.register_blueprint(OPS_BLUEPRINT)

    # Setup jwt for keycloak
    if os.getenv('FLASK_ENV', 'production') != 'testing':
        setup_jwt_manager(app, jwt)

    # Database connection initialize
    db.init_app(app)

    # Database migrate initialize
    migrate.init_app(app, db)

    # Marshmallow initialize
    ma.init_app(app)

    # CLI commands (flask ssl run)
    from centre_api.commands import ssl_cli  # pylint: disable=import-outside-toplevel
    app.cli.add_command(ssl_cli)

    @app.before_request
    def set_origin():
        g.origin_url = request.environ.get('HTTP_ORIGIN', 'localhost')

    @app.before_request
    def forget_auth_api_responses():
        # g outlives a request when an app context is already pushed, as in tests
        AuthApiService.forget_responses()

    build_cache(app)

    @app.after_request
    def set_secure_headers(response):
        """Set CORS headers for security."""
        secure_headers.framework.flask(response)  # pylint: disable=no-member
        response.headers.add('Cross-Origin-Resource-Policy', '*')
        response.headers['Cross-Origin-Opener-Policy'] = '*'
        response.headers['Cross-Origin-Embedder-Policy'] = 'unsafe-none'
        return response

    @app.errorhandler(Exception)
    def handle_error(err):
        # Keep 404/405 as they are; only unexpected errors become 500
        if isinstance(err, HTTPException):
            return err
        if run_mode != 'production':
            # To get stacktrace in local development for internal server errors
            raise err
        current_app.logger.error('Unhandled exception: %s', err, exc_info=err)
        return 'Internal server error', HTTPStatus.INTERNAL_SERVER_ERROR

    # Return App for run in run.py file
    return app


def build_cache(app):
    """Build cache."""
    cache.init_app(app)


def setup_jwt_manager(app, jwt_manager):
    """Use flask app to configure the JWTManager to work for a particular Realm."""

    def get_roles(a_dict):
        realm_access = a_dict.get('realm_access', {})
        realm_roles = realm_access.get('roles', [])

        client_name = current_app.config.get('JWT_OIDC_AUDIENCE')
        resource_access = a_dict.get('resource_access', {})
        client_roles = resource_access.get(client_name, {}).get('roles', [])

        return realm_roles + client_roles

    app.config['JWT_ROLE_CALLBACK'] = get_roles

    jwt_manager.init_app(app)
