"""CampusCare HTTP API. Never log request headers or report text."""
import hashlib
import json
import os
import re
import uuid
from datetime import datetime, timezone

import boto3
from boto3.dynamodb.conditions import Key
from botocore.exceptions import ClientError

table = boto3.resource('dynamodb').Table(os.environ['TABLE_NAME'])


def reply(code, data):
    return {'statusCode': code, 'headers': {'content-type': 'application/json',
            'cache-control': 'no-store'}, 'body': json.dumps(data)}


def handler(event, context):
    auth = (event.get('headers') or {}).get('authorization', '')
    if not re.fullmatch(r'Bearer [a-f0-9]{64}', auth):
        return reply(401, 'Browser key required')
    # Partition isolation applies to every operation, including edits and deletes.
    owner = hashlib.sha256(auth[7:].encode()).hexdigest()
    method = event['requestContext']['http']['method']
    rid = (event.get('pathParameters') or {}).get('id')
    if rid and not re.fullmatch('[0-9a-f]{32}', rid):
        return reply(400, 'Invalid report ID')
    key = {'owner': owner, 'id': rid or uuid.uuid4().hex}
    try:
        if method == 'GET' and not rid:
            query = dict(KeyConditionExpression=Key('owner').eq(owner), ConsistentRead=True)
            items = []
            while True:
                page = table.query(**query)
                for item in page['Items']:
                    del item['owner']
                    items.append(item)
                if 'LastEvaluatedKey' not in page:
                    return reply(200, sorted(items, key=lambda i: i['created'], reverse=True))
                query['ExclusiveStartKey'] = page['LastEvaluatedKey']
        if method == 'DELETE' and rid:
            table.delete_item(Key=key, ConditionExpression='attribute_exists(id)')
            return reply(200, 'Removed')
        if (method == 'POST' and not rid) or (method == 'PUT' and rid):
            body = json.loads(event.get('body') or '{}')
            values = {}
            for field, limit in [('location', 70), ('issue', 400), ('status', 20)]:
                value = body.get(field) if isinstance(body, dict) else None
                if not isinstance(value, str) or not 1 <= len(value.strip()) <= limit:
                    raise ValueError
                values[field] = value.strip()
            values['category'] = body.get('category', 'Other')
            values['priority'] = body.get('priority', 'Medium')
            if values['category'] not in ('Maintenance','Lighting','Wi-Fi','Cleaning','Equipment','Temperature','Other'):
                return reply(400, 'Invalid category')
            if values['priority'] not in ('Low','Medium','High'):
                return reply(400, 'Invalid priority')
            if values['status'] not in ('Open', 'Resolved'):
                raise ValueError
            if rid:
                # Conditional update prevents recreating deleted reports.
                table.update_item(Key=key, ConditionExpression='attribute_exists(id)',
                    UpdateExpression='SET ' + ', '.join(f'#{k}=:{k}' for k in values),
                    ExpressionAttributeNames={'#'+k:k for k in values},
                    ExpressionAttributeValues={':'+k:v for k,v in values.items()})
            else:
                table.put_item(Item={**key, **values, 'created': datetime.now(timezone.utc).isoformat()},
                               ConditionExpression='attribute_not_exists(id)')
            return reply(200 if rid else 201, {'id': key['id']})
        return reply(405, 'Unsupported method')
    except ValueError:
        return reply(400, 'Check the location, description and status.')
    except ClientError as error:
        if error.response['Error']['Code'] == 'ConditionalCheckFailedException':
            return reply(404, 'Report unavailable')
        print('Storage error', error.response['Error']['Code'])
        return reply(503, 'Storage unavailable')
