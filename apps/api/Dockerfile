# Se construye desde la raíz del repositorio, que tiene package-lock.json y packages/schemas:
#   docker build -f apps/api/Dockerfile .

# Los manifiestos se copian antes que el código: así, un cambio en src/ no repite la instalación.
FROM node:22-alpine AS manifests
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/schemas/package.json packages/schemas/
COPY apps/api/package.json apps/api/

FROM manifests AS build
# TypeScript está en la raíz: sin --include-workspace-root no se instalaría.
# La caché se monta: acelera la siguiente construcción y no queda dentro de la imagen.
RUN --mount=type=cache,target=/root/.npm \
    npm ci --include-workspace-root --workspace @sincro/schemas --workspace @sincro/api
COPY tsconfig.base.json ./
COPY packages/schemas packages/schemas
# La API usa los esquemas compilados: van primero.
RUN npm run build --workspace @sincro/schemas
COPY apps/api apps/api
RUN npm run build --workspace @sincro/api

FROM manifests AS runtime
RUN --mount=type=cache,target=/root/.npm \
    npm ci --omit=dev --workspace @sincro/schemas --workspace @sincro/api
COPY --from=build /app/packages/schemas/dist packages/schemas/dist
COPY --from=build /app/apps/api/dist apps/api/dist
COPY apps/api/prisma.config.ts apps/api/
COPY apps/api/prisma apps/api/prisma
WORKDIR /app/apps/api
USER node
# Si un paso falla, el contenedor termina con error y el servidor no llega a arrancar.
# La semilla va compilada: "npm run db:seed" necesita src/, que no está en esta imagen.
# "exec" reemplaza a la consola por Node, que así recibe la señal de cierre de Docker.
CMD ["sh", "-c", "npm run db:migrate && node dist/infrastructure/database/seed/run-seed.js && exec node dist/server.js"]
