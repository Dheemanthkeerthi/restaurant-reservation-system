#!/bin/sh
set -eu

export PORT="${PORT:-80}"
API_URL_VALUE="${API_URL:-http://localhost:8080/api}"

cat <<EOF > /usr/share/nginx/html/env.js
window.__env = {
  apiUrl: "${API_URL_VALUE}"
};
EOF

envsubst '${PORT}' < /etc/nginx/templates/default.conf.template > /etc/nginx/conf.d/default.conf

exec nginx -g 'daemon off;'
