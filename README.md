# Dragon Noodles Cloud

Proyecto final de Servicios Cloud - UTP.

Prototipo academico de una arquitectura cloud simulada
para la gestion de pedidos y cocina.

## Tecnologias

- Docker Desktop y Docker Compose
- WSL 2
- Node.js 22
- MySQL 8.4
- Nginx 1.28
- Prometheus 3.5

## Arquitectura

Cliente -> Nginx -> 3 replicas de pedidos -> MySQL
                 -> Servicio de cocina -> MySQL

Prometheus monitorea las instancias de pedidos y cocina.
La infraestructura utiliza tres redes segmentadas y
volumenes persistentes para datos y metricas.

## Instalacion en Windows

Requisitos: Docker Desktop con WSL 2 y Docker Compose.

1. Copiar .env.example como .env.
2. Configurar las contrasenas de MySQL.
3. Ejecutar los siguientes comandos:

```powershell
docker compose config --quiet
docker compose up -d --build --scale pedidos=3
docker compose ps
```

## Acceso a los servicios

- Pedidos: http://127.0.0.1:8088/api/pedidos
- Cocina: http://127.0.0.1:8088/api/cocina
- Prometheus: http://127.0.0.1:9090/targets

## Resultados experimentales

| Indicador | Resultado |
|---|---:|
| Contenedores activos | 7 |
| Replicas de pedidos | 3 |
| Instancias monitoreadas | 4 |
| Solicitudes de balanceo | 30 |
| Solicitudes por replica | 10 |
| Solicitudes de resiliencia | 100 |
| Solicitudes exitosas | 99 |
| Solicitudes fallidas | 1 |
| Disponibilidad observada | 99% |
| Latencia promedio exitosa | 3.60 ms |
| Latencia P95 exitosa | 5 ms |
| Latencia promedio global | 24.32 ms |
| Persistencia de datos | Validada |

## Tolerancia a fallos

Se detuvo una de las tres replicas de pedidos y se
verifico la continuidad del servicio mediante las
dos instancias restantes.

- Operacion normal: 30/30 solicitudes exitosas.
- Durante el fallo: 39/40 solicitudes exitosas.
- Recuperacion: 30/30 solicitudes exitosas.

La unica solicitud fallida registro 2076 ms.

Los resultados experimentales se encuentran en:

[evidencias/Prueba_Tolerancia_Fallos.csv](evidencias/Prueba_Tolerancia_Fallos.csv)

## Persistencia

Se recreo el contenedor MySQL conservando su volumen.
El pedido registrado mantuvo todos sus datos y estado.

## Seguridad y limitaciones

- Credenciales excluidas del repositorio.
- Puertos publicados exclusivamente en localhost.
- Base de datos aislada mediante redes internas.
- Escalabilidad horizontal manual.
- Resiliencia validada para el servicio de pedidos.
- MySQL, Nginx y el host son puntos unicos de fallo.
- Prototipo academico, no migracion integral del sistema original.
- Sin servicios cloud contratados.

## Detener los servicios

```powershell
docker compose stop
```

No ejecutar docker compose down -v si se desea
conservar los datos almacenados.
