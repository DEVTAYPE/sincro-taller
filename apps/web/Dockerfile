# Se construye desde la raíz del repositorio, que tiene package-lock.json y packages/schemas:
#   docker build -f apps/web/Dockerfile .

FROM node:22-alpine AS build
WORKDIR /app
# Los manifiestos se copian antes que el código: así, un cambio en src/ no repite la instalación.
COPY package.json package-lock.json ./
COPY packages/schemas/package.json packages/schemas/
COPY apps/web/package.json apps/web/
# TypeScript está en la raíz: sin --include-workspace-root no se instalaría.
RUN --mount=type=cache,target=/root/.npm \
    npm ci --include-workspace-root --workspace @sincro/schemas --workspace @sincro/web
COPY tsconfig.base.json ./
COPY packages/schemas packages/schemas
# La web usa los esquemas compilados: van primero.
RUN npm run build --workspace @sincro/schemas
COPY apps/web apps/web
# Vite la lee al compilar: cambiarla al arrancar el contenedor no tiene efecto. Desactivada por
# defecto, para que la casilla del fallo simulado solo aparezca si se pide.
ARG VITE_TEST_MODE=false
RUN npm run build --workspace @sincro/web

FROM nginx:1.30-alpine
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
