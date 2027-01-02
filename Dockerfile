# Static site served by nginx. Works as-is on Railway and Coolify
# (both build this Dockerfile automatically) and on any Docker host.
FROM nginx:1.27-alpine

# Railway injects PORT at runtime; everywhere else we listen on 80.
ENV PORT=80

COPY deploy/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY deploy/12-ipv6.envsh /docker-entrypoint.d/12-ipv6.envsh
RUN chmod +x /docker-entrypoint.d/12-ipv6.envsh

COPY index.html 404.html robots.txt sitemap.xml /usr/share/nginx/html/
COPY about-us       /usr/share/nginx/html/about-us
COPY manufacturing  /usr/share/nginx/html/manufacturing
COPY parts-gallery  /usr/share/nginx/html/parts-gallery
COPY quality        /usr/share/nginx/html/quality
COPY industries     /usr/share/nginx/html/industries
COPY contact-us     /usr/share/nginx/html/contact-us
COPY assets         /usr/share/nginx/html/assets

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- "http://127.0.0.1:${PORT}/healthz" || exit 1
