import json
import os
import unittest

import boto3
from moto import mock_aws


class Reports(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.mock = mock_aws()
        cls.mock.start()
        cls.addClassCleanup(cls.mock.stop)
        os.environ.update(TABLE_NAME='reports', AWS_DEFAULT_REGION='us-east-1')
        from backend.app import handler
        cls.invoke = staticmethod(handler)
        boto3.resource('dynamodb').create_table(TableName='reports', BillingMode='PAY_PER_REQUEST',
            KeySchema=[dict(AttributeName='owner',KeyType='HASH'),dict(AttributeName='id',KeyType='RANGE')],
            AttributeDefinitions=[dict(AttributeName=k,AttributeType='S') for k in ('owner','id')])

    def call(self, method, status, body=None, rid=None, token='a'*64):
        result = self.invoke(dict(headers={'authorization':'Bearer '+token},
            requestContext={'http':{'method':method}}, pathParameters={'id':rid}, body=json.dumps(body)), None)
        self.assertEqual(result['statusCode'], status, result)
        return json.loads(result['body'])

    def test_lifecycle_and_isolation(self):
        data = dict(location='B12',issue='Lamp flickers',status='Open')
        rid = self.call('POST', 201, data)['id']
        self.assertEqual(self.call('GET', 200)[0]['id'], rid)
        self.assertEqual(self.call('GET', 200, token='b'*64), [])
        self.call('PUT', 404, data, rid, 'b'*64)
        self.call('DELETE', 404, None, rid, 'b'*64)
        data.update(status='Resolved', category='Lighting', priority='High')
        self.call('PUT', 200, data, rid)
        updated = self.call('GET', 200)[0]
        for field, value in data.items():
            self.assertEqual(updated[field], value)
        self.call('PUT', 400, dict(data,priority='Invalid'), rid)
        self.call('DELETE', 200, rid=rid)
        self.assertEqual(self.call('GET', 200), [])
        self.call('PUT', 404, data, rid)

    def test_bad_input(self):
        self.call('GET', 401, token='')
        self.call('POST', 400, dict(location=' ',issue='Lamp',status='Open'))
        self.call('POST', 400, dict(location='Desk',issue='Lamp',status='Unknown'))
