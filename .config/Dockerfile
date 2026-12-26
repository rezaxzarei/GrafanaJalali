ARG grafana_version=13.2.4
ARG grafana_image=grafana
ARG grafana_repository

FROM ${grafana_repository:-grafana/${grafana_image}}:${grafana_version}

ARG anonymous_auth_enabled=false
ARG development=false
ARG TARGETARCH

ENV DEV="${development}"
ENV GF_AUTH_ANONYMOUS_ORG_ROLE="Viewer"
ENV GF_AUTH_ANONYMOUS_ENABLED="${anonymous_auth_enabled}"
ENV GF_AUTH_BASIC_ENABLED="true"
ENV GF_DEFAULT_APP_MODE="production"

ENV GF_PATHS_HOME="/usr/share/grafana"
WORKDIR $GF_PATHS_HOME

USER root

RUN if [ "${development}" = "true" ]; then \
    if grep -i -q alpine /etc/issue; then \
        apk add --no-cache supervisor inotify-tools git; \
    elif grep -i -q ubuntu /etc/issue; then \
        DEBIAN_FRONTEND=noninteractive && \
        apt-get update && \
        apt-get install -y --no-install-recommends supervisor inotify-tools git && \
        rm -rf /var/lib/apt/lists/*; \
    else \
        echo 'ERROR: Unsupported base image' && /bin/false; \
    fi; \
    sed -i 's|</body>|<script src="http://localhost:35729/livereload.js"></script></body>|g' /usr/share/grafana/public/views/index.html; \
    fi

COPY supervisord/supervisord.conf /etc/supervisor.d/supervisord.ini
COPY supervisord/supervisord.conf /etc/supervisor/conf.d/supervisord.conf
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

USER grafana

ENTRYPOINT ["/entrypoint.sh"]
