FROM alpine:3.24.1

# Instalar dependencias y configurar la zona horaria
ENV TZ=America/Argentina/Mendoza
RUN apk upgrade -U
RUN apk add --no-cache npm chromium #tzdata
#RUN cp /usr/share/zoneinfo/America/Argentina/Mendoza /etc/localtime

# Configurar usuario no root
RUN addgroup -g 1001 -S bot && \
    adduser -S bot -u 1001 -G bot

WORKDIR /app

# Copiar código, configuración, base de datos y demás en la imagen
COPY package.json ./
COPY config/ ./config/
COPY json/ ./json/
COPY src/ ./src/
COPY LICENCE ./
COPY tsconfig.json ./
RUN mkdir cache

RUN npm install 
RUN npm run build

RUN chown -R bot:bot /app

VOLUME ["/app/cache", "/app/config"]
CMD ["npm", "start"]
