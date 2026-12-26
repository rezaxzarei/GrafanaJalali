#!/bin/sh

if [ "${DEV}" != "true" ]; then
    exec /run.sh
fi

export GF_DEFAULT_APP_MODE="development"

if grep -i -q alpine /etc/issue; then
    exec /usr/bin/supervisord -c /etc/supervisord.conf
elif grep -i -q ubuntu /etc/issue; then
    exec /usr/bin/supervisord -c /etc/supervisor/supervisord.conf
else
    echo 'ERROR: Unsupported base image'
    exit 1
fi
