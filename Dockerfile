FROM node:22-alpine
WORKDIR /srv
COPY package.json .
RUN npm install --omit=dev --no-audit --no-fund
COPY backend/ backend/
COPY frontend/ frontend/
USER node
EXPOSE 3000
CMD ["node","backend/server.js"]
