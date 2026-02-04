FROM node:20-slim

# Install OpenSSL (required by Prisma on Linux)
RUN apt-get update && apt-get install -y openssl

WORKDIR /usr/src/app

COPY package*.json ./

RUN npm install

# 1. Copy the prisma directory specifically
COPY prisma ./prisma/

# 2. Generate the Prisma Client
RUN npx prisma generate

COPY . .

EXPOSE 3000

# CMD ["sh", "-c", "npx prisma migrate deploy && npm dev"]
CMD ["sh", "-c", "npx prisma migrate deploy && npm run dev"]