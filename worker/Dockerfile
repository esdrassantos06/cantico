FROM node:22-alpine AS base

RUN addgroup --system --gid 1001 worker && \
    adduser --system --uid 1001 worker

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev && npm install --no-save tsx

COPY tsconfig.json ./
COPY src ./src

USER worker

# Sem EXPOSE: o worker não disponibiliza porta pública.
# O contentor fica ativo; o tick é disparado pelo Scheduled Task do Coolify.
CMD ["tail", "-f", "/dev/null"]
