# One image runs the whole app: Express serves the API and the built React front-end on one URL.
# docker build -t internconnect . && docker run -p 5000:5000 --env-file server/.env internconnect

FROM node:22-alpine AS web
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.js ./
COPY public ./public
COPY src ./src
RUN npm run build

FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY server/package.json server/package-lock.json ./server/
RUN npm --prefix server ci --omit=dev
COPY server ./server
# the seed script reuses the front-end demo data
COPY src/data ./src/data
COPY src/lib ./src/lib
COPY --from=web /app/dist ./dist
USER node
EXPOSE 5000
CMD ["node", "server/src/server.js"]
