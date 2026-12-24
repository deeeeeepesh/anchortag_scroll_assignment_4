# Static site served by nginx. Works on Railway, Coolify, Hostinger VPS
# (docker compose), or any Docker host. Listens on $PORT (default 8080).
FROM nginx:1.27-alpine

# nginx's entrypoint renders /etc/nginx/templates/*.template with envsubst
COPY deploy/nginx.conf.template /etc/nginx/templates/default.conf.template
ENV PORT=8080
ENV NGINX_ENVSUBST_OUTPUT_DIR=/etc/nginx/conf.d

# Site files
WORKDIR /usr/share/nginx/html
RUN rm -f ./*
COPY index.html about.html manufacturing.html parts.html quality.html contact.html 404.html robots.txt sitemap.xml ./
COPY assets ./assets

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:${PORT}/ >/dev/null || exit 1
