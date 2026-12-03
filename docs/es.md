# Maico (ventilation)

Controle y supervise una ventilación con recuperación de calor Maico WS desde Gladys, en su red local (Modbus TCP). Nada pasa por una nube.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Maico (ventilation)** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

1. Active **Modbus TCP** en la unidad (firmware 1.1.1 o posterior) y anote su dirección IP. Asígnele una dirección fija en el router.
2. En la pestaña **Configuración**, introduzca la **dirección IP**. Mantenga el puerto (502) y la dirección Modbus (10) salvo que los haya cambiado en la unidad.
3. Guarde y haga clic en **Probar la conexión**.

La unidad admite una sola conexión Modbus a la vez: la integración se conecta solo para leer o escribir y luego se desconecta. Cierre otros clientes Modbus si la prueba falla.

## Uso

Abra la pestaña **Descubrimiento** y añada el dispositivo **Maico WS**. Ofrece:

- controles: nivel de ventilación (apagado, protección contra la humedad, reducida, nominal, intensiva), modo de funcionamiento, refuerzo, modo verano, temperatura objetivo de la habitación;
- sensores: temperaturas de la habitación, exterior, de impulsión, de extracción y de expulsión, humedad del aire extraído, caudales, días hasta el cambio de filtro, avería.

Los valores se actualizan cada minuto por defecto (ajuste **Intervalo de actualización**).

## Escenas y paneles

Disparadores: **Nivel de ventilación cambiado**, **Avería detectada**, **Cambio de filtro próximo** (14 días o menos).

Acciones: **Ajustar el nivel de ventilación**, **Ventilación de refuerzo**, **Actualizar los datos de la unidad** (devuelve nivel, temperatura de la habitación y avería).

Widget **Ventilación**: temperaturas, nivel, modo, filtros, avería y botones para los niveles reducida, nominal e intensiva y el refuerzo.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-maico-ventilation/issues). La tabla de registros sigue la documentación Modbus de Maico; otros modelos de la gama pueden ofrecer otros valores.
