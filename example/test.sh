#!/usr/bin/env sh
# The same payment sent five times at once with one key, then the key reused with another amount.
api=http://idem-api:3000/payments
key=3d9e4d7a-84e0-4bc8-aea1-264377393dda
for i in 1 2 3 4 5; do
  curl -s -o /tmp/r$i -w "%{http_code}" -X POST $api -H "Idempotency-Key: $key" \
    -H "content-type: application/json" -d '{"orderId":"123","amount":1000}' > /tmp/s$i &
done
wait
for i in 1 2 3 4 5; do echo "$(cat /tmp/s$i) $(grep -o '"id":"[^"]*"' /tmp/r$i)"; done
curl -s -w " %{http_code}\n" -X POST $api -H "Idempotency-Key: $key" \
  -H "content-type: application/json" -d '{"orderId":"123","amount":2000}'
