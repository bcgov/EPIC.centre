# Copyright © 2024 Province of British Columbia
#
# Licensed under the Apache License, Version 2.0 (the 'License');
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#     http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an 'AS IS' BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.
"""Exposes all of the resource endpoints mounted in Flask-Blueprint style.

Uses restplus namespaces to mount individual api endpoints into the service.

All services have 2 defaults sets of endpoints:
 - ops
 - meta
That are used to expose operational health information about the service, and meta information.
"""
import os
from http import HTTPStatus

from flask import Blueprint

from .access_audit import API as ACCESS_AUDIT_API
from .access_requests import API as ACCESS_REQUESTS_API
from .admin_config import API as ADMIN_CONFIG_API
from .apihelper import Api
from .app_config import API as APP_CONFIG_API
from .application_urls import API as APPLICATION_URLS_API
from .applications import API as APPLICATIONS_API
from .eao_analytics import API as EAO_ANALYTICS_API
from .ops import API as OPS_API
from .ssl_certificates import API as SSL_CERTIFICATES_API
from .user_application import API as USER_APPLICATION_API
from .user_settings import API as USER_SETTINGS_API
from .users import API as USERS_API


__all__ = ('API_BLUEPRINT', 'OPS_BLUEPRINT')

URL_PREFIX = '/api/'
API_BLUEPRINT = Blueprint('API', __name__, url_prefix=URL_PREFIX)
OPS_BLUEPRINT = Blueprint('API_OPS', __name__, url_prefix='/ops')

# Swagger UI and swagger.json are off unless ENABLE_SWAGGER=true (set in sample.env for local use)
ENABLE_SWAGGER = os.getenv('ENABLE_SWAGGER', 'false').lower() == 'true'

authorizations = {
    'bearer_auth': {
        'type': 'apiKey',
        'in': 'header',
        'name': 'Authorization',
        'description': "Add 'Bearer ' before your token"
    }
}

API_OPS = Api(
    OPS_BLUEPRINT,
    title='Service OPS API',
    version='1.0',
    description='The Core API for the Reports System',
    enable_docs=ENABLE_SWAGGER,
)

API_OPS.add_namespace(OPS_API, path='/')

API = Api(
    API_BLUEPRINT,
    title='CENTRE API',
    version='1.0.0',
    description='The Core API for CENTRE',
    authorizations=authorizations,
    enable_docs=ENABLE_SWAGGER,
)

# HANDLER = ExceptionHandler(API)


@API.errorhandler(PermissionError)
def handle_permission_error(error):
    """Return 403 for permission errors."""
    return {'message': str(error)}, HTTPStatus.FORBIDDEN


API.add_namespace(APPLICATIONS_API)
API.add_namespace(APPLICATION_URLS_API)
API.add_namespace(SSL_CERTIFICATES_API)
API.add_namespace(APP_CONFIG_API)
API.add_namespace(ADMIN_CONFIG_API)
API.add_namespace(USER_APPLICATION_API)
API.add_namespace(USERS_API)
API.add_namespace(ACCESS_REQUESTS_API)
API.add_namespace(ACCESS_AUDIT_API)
API.add_namespace(USER_SETTINGS_API)
API.add_namespace(EAO_ANALYTICS_API)
