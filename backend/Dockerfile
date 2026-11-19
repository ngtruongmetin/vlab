FROM node:20-alpine AS base
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM base AS development
COPY . .
EXPOSE 58742
CMD ["npm", "run", "dev"]

FROM base AS production
COPY . .
EXPOSE 58742
CMD ["npm", "start"]
