FROM node:22-alpine@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400 AS build
WORKDIR /app
RUN apk add --no-cache libwebp-tools
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --ignore-scripts --no-audit --no-fund

# Keep WebP conversion cached when TypeScript, CSS or HTML changes.
ENV ANTAS_WEBP=1
COPY tools/assets.ts ./tools/
COPY assets/ ./assets/
RUN node tools/assets.ts

COPY src/ ./src/
COPY tools/ ./tools/
COPY tsconfig.json index.html ./
RUN npm run typecheck && node tools/build.ts \
    && gzip -9k dist/index.html dist/assets/game.css dist/assets/game.js

FROM busybox:musl@sha256:d08c8fa1bd2ff48a2e28bab531d5076edf66eed42730a526557206210ebe529c
WORKDIR /www
COPY httpd.conf /etc/httpd.conf
COPY --from=build /app/dist/ ./
USER 65532:65532
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=3s --retries=3 \
    CMD ["wget", "-q", "--spider", "http://127.0.0.1:8080/"]
CMD ["httpd", "-f", "-p", "8080"]
