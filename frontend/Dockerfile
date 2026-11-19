FROM node:20-alpine AS base
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM base AS development
COPY . .
EXPOSE 58741
CMD ["npm", "run", "dev"]

FROM base AS build
COPY . .
RUN npm run build
