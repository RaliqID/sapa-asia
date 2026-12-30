FROM node:24-alpine

WORKDIR /app

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8080

COPY --chown=node:node package.json Procfile ./
COPY --chown=node:node assets ./assets
COPY --chown=node:node landing ./landing

RUN mkdir -p /app/.local && chown -R node:node /app/.local

USER node

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/landing/" > /dev/null || exit 1

CMD ["node", "landing/preview.mjs"]
