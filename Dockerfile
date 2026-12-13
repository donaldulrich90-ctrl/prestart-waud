FROM node:22-alpine

ENV NODE_ENV=production \
    PORT=3000 \
    DATA_DIR=/data \
    TZ=Africa/Ouagadougou

WORKDIR /app
COPY . .
RUN mkdir -p /data

EXPOSE 3000
VOLUME ["/data"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD wget -qO- http://127.0.0.1:3000/api/sante || exit 1

CMD ["node", "--disable-warning=ExperimentalWarning", "server.js"]
