<h1 align="center">🚌 mendotran-whatsapp-bot 🏃‍♀️</h1>

<div align="center">
<img src="./docs/WSP-plus-Mendotran.png" alt="Banner del proyecto">
</div>

**Mendotran-whatsapp-bot** es un bot para WhatsApp que te permite consultar los
horarios de los colectivos y el metrotranvía de la provincia de Mendoza
(Argentina) de manera rápida y sencilla.

Utiliza el servicio oficial [Mendotran](https://mendotran.mendoza.gov.ar/) y la
librería [whatsapp-web.js](https://github.com/pedroslopez/whatsapp-web.js) para
funcionar, ofreciendo una alternativa eficiente, [y que ahorra datos](#pros-y-contras),
a la aplicación oficial.

## Guía de uso

### 1. Identificar tu parada

Cada parada de colectivo en Mendoza tiene un código único. Lo encontrarás en la
señalética instalada en la propia parada.

<div align="center">
<img src="./docs/ejemplo-parada.jpg" alt="Donde localizar el número de parada">
</div>

*Fuente de la fotografía: ["MendoTran: comenzaron a instalar la señalética en algunas paradas" - Diario El Sol Mendoza](https://www.elsol.com.ar/el-sol/mendotran-comenzaron-a-instalar-la-senaletica-en-algunas-paradas/)*

### 2. Lista de comandos

Envia estos comandos al bot por WhatsApp.

| Alias | Sintaxis | Función | Ejemplo |
| :-: | :-: | :-: | :-: |
| **❓ / Ayuda / Help / ?** | `Ayuda *[Comando]` | Muestra información sobre el uso de un comando específico. | `Ayuda Micro` |
| **🚍 / Micro / M** | `Micro [Línea]` *[Nº de parada]* | Obtener los horarios de **una línea de colectivo** en una parada determinada. | `Micro 120 M14408` |
| **🚏 / Parada / P** | `Parada [Nº de parada]` | Obtener **todos los horarios** de todas las líneas que pasan por una parada.  | `Parada M5707` |
| **🚊 / Estación / Estacion / <br> Metro / Metrotranvía / Metrotranvia** | `Estación [Nombre de la estación]` | Obtener los horarios de una estación de metrotranvía. | `Estacion Godoy` |

## Demostración

### Horario de un micro específico en una parada
<div align="center">
<img src="./docs/demo.gif" alt="Demo de comando micro">
</div>

### Todos los horarios de una parada
<div align="center">
<img src="./docs/demo2.gif" alt="Demo de comando parada">
</div>

> [!NOTE]
> Puede omitir la "M" o "L", según corresponda, y dejar solo el número de parada.

En el caso que la parada no posea cartel, o el mismo esté vandalizado, el bot
puede localizarla usando su ubicación **(Funcionalidad deshabilitada
temporalmente, ver [Parada cercana a tu ubicación](#parada-cercana-a-tu-ubicación))**.

### Horarios del [metrotranvía](https://stmendoza.com/metrotranvia/) en cierta estación

<div align="center">
<img src="./docs/demo5.gif" alt="Demo de comando estación">
</div>

> [!NOTE]
> Este comando admite 4 formas de ser invocado, más información en la lista de comandos.

## Instalación

> [!NOTE]
> Este bot ha sido probado en sistemas **Linux** y **OpenBSD**. Puede que
> necesite ajustes para funcionar en Windows, macOS u otros sistemas.

### 1. Instalar dependencias

Instale los siguientes paquetes.

```
git npm chromium
```

#### En Debian/Ubuntu

```shell
sudo apt update
sudo apt install git npm chromium
```

#### En OpenBSD

```shell
doas pkg_add git node chromium
```

### 2. Clonar el repositorio

Clonar repositorio **Codeberg**:

```shell
git clone https://codeberg.org/atuta/mendotran-whatsapp-bot.git
```

Clonar repositorio **GitHub**:

```shell
git clone https://github.com/Lautauro/mendotran-whatsapp-bot.git
```

### 3. Instalar dependencias de Node.js

Como el programa no usa el navegador Chromium que viene incluído en la librería
Puppeteer es recomendable evitar que se descargue en primer lugar exportando la
siguiente variable de entorno.

```shell
export PUPPETEER_SKIP_DOWNLOAD=1
```

En caso de usar OpenBSD es muy importante exportar esta variable ya que sino
las dependencias fallarán en instalarse.

Luego, podemos proceder con la instalación de dependencias.

```shell
cd mendotran-whatsapp-bot
npm install
```

### 4. Compilar el proyecto e iniciar el servidor

Puede hacerlo de dos formas:

```shell
npm run build
npm run start
```

o

```shell
npm run dev
```

La primera vez que inicies el bot, deberás escanear un código QR con una cuenta
de WhatsApp para sincronizar la sesión. Recomiendo usar un número de teléfono
exclusivo para el bot, ya que al utilizar una librería no oficial,
[whatsapp-web.js](https://github.com/pedroslopez/whatsapp-web.js), tu cuenta
podría ser baneada si Meta considera que infringe sus políticas.

## ¿Cómo funciona?

<div align="center">
<img src="./docs/mendotran-grafico.png" alt="Gráfica del funcionamiento del bot">
</div>

*Fuentes:
[smartphone.svg](https://commons.wikimedia.org/wiki/File:Smartphone-.svg)
[whatsapp-icon.svg](https://commons.wikimedia.org/wiki/File:2062095_application_chat_communication_logo_whatsapp_icon.svg)
[server.svg](https://commons.wikimedia.org/wiki/File:Server2_by_mimooh.svg)
[Isotipo de
Mendotran](https://designacomunicacion.com/wp-content/uploads/2025/05/manual-corporativo-mendotran.pdf)*

El bot utiliza una versión local de la base de datos de Mendotran ubicada en
**.json/**, en especial hablamos de los archivos **mendotran-buses.json** y
**mendotran-stops.json**. Esto permite reducir la cantidad de peticiones que se
hacen al servidor de Mendotran. Si por cualquier motivo necesita regenerar este
archivo, bastará con iniciar el bot de la siguiente manera:

```shell
npm run refresh
```

Esto sobrescribirá a **mendotran-buses.json** y **mendotran-stops.json**. Los
archivos viejos serán conservados bajo el nombre de **mendotran-buses.json.old**
y **mendotran-stops.json.old** respectivamente.

> [!NOTE]
> En mi experiencia el número de paradas de colectivos detectadas por la
> regeneración de la base de datos varía según si se ejecuta un fin de semana.
> Es un comportamiento que aún no logro explicar del todo.

<div align="center">
<img src="./docs/base-de-datos.png" alt="Base de datos mendotran">
</div>

Así se ve más o menos la estructura de la base de datos:

```json
// Versión de la base de datos:
"version": 1,
// Lista de paradas:
"stops": {
	// Número de la parada
	"M8845": {
		// ID interna:
		"id": "1606_62489",
		// Dirección:
		"address": "Av. San Martín (Luján de Cuyo, Mendoza)",
		// Colectivos que paran ahí:
		"busList": [
			"701",
			"704",
			"705",
			"708",
			"713",
			"714",
			"764",
			"766",
			"767"
		]
    }
},
// Lista de micros:
"buses": {
	// Número de la línea
	"701": {
		// ID interna:
		"id": "1606_166733",
		// Cartel del micro:
		"shortName": "701 UGARTECHE - Bº TIERRA SOL Y LUNA",
		// Color del colectivo:
		"color": "🟦"
	}
}
```

## Parada cercana a tu ubicación

> [!WARNING]
> La funcionalidad que permitía buscar la parada más cercana a una ubicación
> enviada fue **eliminada en la versión 1.1** debido a cambios en la API de
> Mendotran. Lo idela sería buscar una forma de re-implementarla en el futuro.

Si se desconoce el número de parada, enviando una ubicación al bot y
respondiendo a la misma con alguno de los comando (parada, micro, etc), el
sistema se encargará de buscar la parada más cercana y despachar sus horarios.

**Comando "micro"** para saber los horarios de **UNA** línea en específico:

<div align="center">
<img src="./docs/demo3.gif" alt="Demo de comando 'micro' usando la ubicación enviada por el usuario">
</div>

**Comando "parada"** para mostrar los horarios de **TODOS** los colectivos de una parada:

<div align="center">
<img src="./docs/demo4.gif" alt="Demo de comando 'parada' usando la ubicación enviada por el usuario">
</div>

## Pros y contras

> **TLDR:** Este bot ofrece una forma conveniente y rápida de acceder a la
> información de horarios de colectivos, aunque requiere un poco de configuración
> inicial y puede no ser ideal para todos los usuarios.

| PROS | CONTRAS |
| :---: | :---: |
| **Ahorro de datos:** No necesitas abrir la app de Mendotran, lo que es ideal si tenes WhatsApp gratis con tu compañía. | **Requiere un servidor:** El bot debe estar ejecutándose en un servidor para funcionar. |
| **Rapidez:** Puede ser más rápido que la aplicación oficial, especialmente si el servidor es rápido. | **Curva de aprendizaje:** Puede que algunas personas prefieran una interfaz gráfica a los comandos de texto. |
| **Privacidad:** Al interactuar con el bot, tu teléfono no se comunica directamente con los servidores de Mendotran. | **Dependencia de WhatsApp:** Si te preocupa la privacidad, usar WhatsApp ya es un punto en contra. |
| **Ahorro de espacio:** No necesitas tener la app de Mendotran instalada en tu teléfono. | **Identificar la parada:** Necesitas el código de la parada. |

## Descargo de responsabilidad

Este proyecto no está afiliado, asociado, autorizado, respaldado ni relacionado
de ninguna manera oficialmente con WhatsApp ni con ninguna de sus subsidiarias o
afiliadas. El sitio web oficial de WhatsApp se encuentra en
[whatsapp.com](https://whatsapp.com/). "WhatsApp", así como los nombres, marcas,
emblemas e imágenes relacionados, son marcas registradas de sus respectivos
propietarios. Además, no se garantiza que no se le bloquee por utilizar este
método. WhatsApp no permite bots ni clientes no oficiales en su plataforma, por
lo que no debe considerarse totalmente seguro.

*Descargo adaptado del [descargo de responsabilidad de
whatsapp-web.js](https://github.com/pedroslopez/whatsapp-web.js/?tab=readme-ov-file#disclaimer).*
