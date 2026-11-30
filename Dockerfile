FROM node:24-slim

WORKDIR /app
RUN chown node:node /app
USER node

# install dependencies (prisma CLI is a devDependency, so keep them all)
COPY --chown=node:node package*.json ./
RUN npm ci

COPY --chown=node:node . .

# generate the Prisma client (a dummy URL is enough, no database is needed here)
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" npx prisma generate

ENV NODE_ENV=production
EXPOSE 5010
CMD ["node", "src/server.ts"]