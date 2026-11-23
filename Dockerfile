# The news API for a server. Scraping is not in here: it runs on a local machine and
# writes to the same Postgres. Settings come from the environment (see .env.example);
# inside a container set HOST=0.0.0.0.
FROM node:26.13.1-trixie-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY nest-cli.json tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

FROM node:26.13.1-trixie-slim
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8100
WORKDIR /app
COPY --from=build --chown=node:node /app/package.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
USER node
EXPOSE 8100
CMD ["node", "dist/main.js"]
