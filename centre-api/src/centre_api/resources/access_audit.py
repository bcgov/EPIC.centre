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
"""API endpoints for the log of access changes made through Centre."""
from http import HTTPStatus

from flask_restx import Namespace, Resource

from centre_api.auth import auth
from centre_api.resources.apihelper import Api as ApiHelper
from centre_api.services.access_audit_service import AccessAuditService


API = Namespace('access-audit', description='Endpoints for the log of access changes made through Centre')


@API.route('', methods=['GET'])
class AccessAuditLog(Resource):
    """Resource for the access log."""

    @staticmethod
    @ApiHelper.swagger_decorators(API, endpoint_description='Fetch the access changes the caller may see')
    @auth.require
    def get():
        """Fetch the access changes the caller may see, newest first."""
        return AccessAuditService.get_all(), HTTPStatus.OK
