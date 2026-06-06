FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
COPY server ./server

ENV NODE_ENV=production
ENV LOGDRIVE_AI_PROXY_PORT=8787

EXPOSE 8787

CMD ["node", "server/ai-proxy.mjs"]
