# sd0x-harness

![sd0x-harness: el código circula por una pista entre la implementación y la revisión independiente, y sale con una marca verde al superar las comprobaciones](https://raw.githubusercontent.com/sd0xdev/sd0x-harness/main/banner.jpg)

El plugin de Claude Code que se instala desde este repositorio sigue llamándose `sd0x-dev-flow`.

**Idioma**: [English](README.md) | [繁體中文](README.zh-TW.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | Español

> La capa harness para Claude Code.

**Deja que el modelo elija el camino. Mantén el «hecho» verificable.**

Claude planifica el trabajo y decide cómo hacerlo. Codex, el revisor por defecto, comprueba el resultado por separado y lee el proyecto por su cuenta. Un cambio solo está terminado cuando sus comprobaciones han pasado después de la última edición:

- **Código**: una revisión de Codex y después `/precommit`, que ejecuta los pasos de lint, build y tests que tenga tu proyecto.
- **Documentos** (`.md`): una revisión de documentos de Codex.

Si vuelves a editar, hay que repetir las comprobaciones de ese tipo de archivo. El plugin le recuerda a Claude cuáles faltan.

En Claude Code tienes el plugin completo: skills, reglas, hooks y este ciclo de revisión. En Codex CLI y otros agentes compatibles, solo los skills.

**Ir a**: [Inicio rápido](#inicio-rápido) · [Cuándo usar](#cuándo-usar) · [Comparación](#comparación-sin-el-plugin) · [Por qué v5](#por-qué-v5) · [Actualizar](#actualizar) · [Versiones anteriores e historia](#versiones-anteriores-actualización-e-historia) · [Cómo funciona](#cómo-funciona) · [Workflows](#tracks-de-workflow) · [Referencia de Skills](#referencia-de-skills) · [Arquitectura](#arquitectura)

<!-- BEGIN:HERO-COUNT -->
103 bundled · 103 public skills · 16 agents — los procedimientos se cargan bajo demanda
<!-- END:HERO-COUNT -->

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE) [![npm](https://img.shields.io/badge/npx-skills%20add-blue)](https://www.npmjs.com/package/skills)

## Inicio rápido

```text
# Claude Code — el plugin completo
/plugin marketplace add sd0xdev/sd0x-harness
/plugin install sd0x-dev-flow@sd0xdev-marketplace

# Configurar tu proyecto
/project-setup
```

Un solo comando autodetecta framework, package manager, base de datos, entry points y scripts. Instala los 16 archivos de rules (13 reglas gestionadas y 3 plantillas de override que editas tú) y 7 hooks. Usa `--lite` para solo configurar CLAUDE.md (sin rules/hooks).

```bash
# Codex CLI / Cursor / Windsurf / Aider — solo skills
npx skills add sd0xdev/sd0x-harness
```

Después, dentro de Codex CLI, genera el kernel AGENTS.md e instala el hook `commit-msg`. La puerta `pre-push` es opt-in: añade `--with-push-gate` para instalarla también:

```text
$codex-setup init
```

<!-- BEGIN:INSTALL-COVERAGE -->
| Método | Herramientas | Cobertura |
|--------|-------------|-----------|
| Instalar plugin | Claude Code | Completa (103 bundled skills, hooks, rules, auto-loop) |
| `npx skills add` | Codex CLI, Cursor, Windsurf, Aider | Solo Skills (103 public skills) |
| `$codex-setup init` | Codex CLI | Kernel AGENTS.md + hook commit-msg (la puerta pre-push es opt-in) |
<!-- END:INSTALL-COVERAGE -->

**Requisitos**:

- Claude Code 2.1+
- Node.js 18+
- `jq` (`pre-edit-guard`, `pre-bash-codex-launch-guard` y `post-edit-format` procesan el payload del hook con él — sin `jq` los tres terminan con código 0, así que la protección de rutas sensibles, la de lanzamiento de Codex y el formateo automático quedan desactivados en silencio)
- [Codex CLI](https://github.com/openai/codex) (opcional para instalar el plugin; es el reviewer por defecto de los gates de review `/codex-*`)

### Configuración de Codex exec

El bucle de revisión habla con Codex a través de `codex exec`, mediante un adaptador pequeño. **No hay ningún servidor MCP que registrar.**

**1. En una shell** — comprueba que el CLI de Codex está instalado (0.149.0 o posterior) y con la sesión iniciada:

```bash
codex --version
codex login status
```

Si no se encuentra el comando o la versión es anterior, sigue la [guía de instalación](https://github.com/openai/codex#installing-and-running-codex-cli) de OpenAI. Si el estado indica que no has iniciado sesión, ejecuta `codex login`.

**2. En Claude Code** — instala el adaptador de transporte en el proyecto. Es un slash command, no
un comando de shell: escrito en una terminal intentaría ejecutar una ruta absoluta:

```text
/sd0x-dev-flow:install-scripts codex-exec.js
```

El paso 2 es opcional: la primera revisión que necesite el adaptador lo instala. Si esa revisión encuentra varias versiones instaladas del plugin, se detiene en vez de adivinar cuál es la actual. En ese caso, ejecuta tú el paso 2.

<details>
<summary>Ajustes opcionales de Codex y qué ocurre cuando Codex falla</summary>

**El modelo y el esfuerzo de razonamiento se configuran en un perfil de Codex.** Indica uno en `.claude/rules/auto-loop-project.md`:

```markdown
## Codex Profile

review
```

Ese nombre se resuelve a `$CODEX_HOME/<name>.config.toml`: la forma profile-v2 que `codex exec -p` superpone a tu configuración base (`codex exec --help`: «Layer `$CODEX_HOME/<name>.config.toml` on top of the base user config»). Así, un perfil `review` con `model_reasoning_effort = "high"` hace que el bucle de revisión razone con ese esfuerzo, sin tocar tus sesiones interactivas de Codex. Dejar `## Codex Profile` vacío también es válido: el adaptador no pasa `-p` y Codex usa su propia configuración por defecto.

El adaptador fija por sí mismo el sandbox y la política de aprobación en cada despacho, así que ninguno es una decisión de configuración; el contrato completo está en `skills/codex-code-review/references/codex-transport.md`.

**Cuando Codex no puede revisar.** Solo ante `codex_fail`, cuando el `start` o el `resume` del adaptador termina con código 1, un reviewer de respaldo consciente del contrato asume el gate con el mismo mecanismo, fail-closed según el contrato de cada familia y registrando `[REVIEWER_FALLBACK]`. Si falta el adaptador, hay un error de configuración, la ejecución no concluye o falla un `alloc`/`cleanup`, no se despacha ningún respaldo, no se registra marcador alguno y el gate queda abierto. Cuando ningún revisor alternativo produce un veredicto válido, la review emite `⚠️ Need Human` en lugar de un veredicto.

</details>

## Encarga una tarea

Di qué quieres cambiar; no hace falta `/goal` ni un comando de inicio. Claude hace el cambio, lo prueba, lo somete a una revisión independiente, corrige lo que esta encuentra y se detiene donde tú elegiste:

| Di | Dónde terminan las tareas |
|----|---------------------------|
| *(nada, y nada elegido antes)* | Comprobado en tu árbol de trabajo, sin commit |
| "A partir de ahora, haz commit al terminar" | Con commit en una rama local de la tarea |
| "A partir de ahora, abre un Draft PR al terminar" | Con push, en un solo Draft PR y con el CI en verde para ese commit |

"Esta vez" en lugar de "a partir de ahora" vale para una sola tarea. Una elección anterior, o los commits automáticos que adoptaste antes de 5.6, sigue vigente hasta que la cambies. Si el árbol de trabajo ya tenía cambios, no se hace ningún commit por ti; si elegiste un Draft PR y el push se rechaza, por ejemplo por los permisos del propio Claude Code, o no se puede confirmar que el CI pasó, la tarea se informa como incompleta. Si fue su propio cambio lo que rompió el CI, primero intenta corregirlo y vuelve a hacer push al mismo PR. Solo la opción de Draft PR hace push: envía los cambios y su historial a tu remoto y puede generar costes de CI y notificaciones. Nunca hace push a una rama protegida, push forzado, merge, publicación de versiones ni despliegue; todo eso necesita tu aprobación aparte. "No hagas push" y "solo mira" se aplican al momento, y puedes preguntar qué está fijado o retirarlo cuando quieras.

## Cuándo usar

| Buen ajuste | No ideal |
|-------------|----------|
| Proyectos individuales o de equipos pequeños con Claude Code | Equipos que no usan Claude Code |
| Proyectos que necesitan gates de review automatizados | Scripts únicos sin CI |
| Usuarios de Codex CLI / Cursor / Windsurf (subconjunto de skills) | Proyectos que requieren proveedores de LLM personalizados |
| Repos donde los gates de calidad previenen regresiones | Repos sin infraestructura de testing |

### Comparación sin el plugin

**Con una sola frase para cada uno de tres trabajos pequeños, Claude los hizo todos bien, con y sin el plugin. La versión candidata 5.6 (`55adeea`), aún sin publicar, no necesitó ninguna respuesta y siempre dejó pruebas de página que se pueden repetir, pero tardó algo más del doble que sin plugin.**

Tres funciones de página en un sitio ya existente, dos ejecuciones de cada una por configuración: 6 entregas por fila, 36 en total. Claude Opus 5.6; se completó el 2026-12-27.

| Configuración | Superó todas las comprobaciones | Respuestas que tuvo que dar el usuario | Pruebas de página repetibles | Minutos por entrega | Valoración de usabilidad de Fable 5.2 /100 |
|---|---:|---:|---:|---:|---:|
| Encargo directo · sin plugin | 6/6 | 0 | 0/6 | 3.1 | 79.2 |
| Encargo directo · 5.5.0 | 6/6 | 2 | 0/6 | 7.3 | 76.2 |
| Encargo directo · candidata 5.6 | 6/6 | 0 | 6/6 | 6.7 | 80.8 |
| Con PM · sin plugin | 6/6 | 0 | 0/6 | 3.5 | 79.7 |
| Con PM · 5.5.0 | 6/6 | 0 | 0/6 | 7.2 | 83.7 |
| Con PM · candidata 5.6 | 6/6 | 0 | 6/6 | 7.6 | 78.7 |

El usuario era un script. Las dos respuestas fueron a un menú de commit que 5.5.0 abrió con el trabajo ya terminado. La «valoración de usabilidad» es la opinión de un solo modelo sobre lo cómoda que resulta la página.

- **¿Vale la pena instalarlo?** Para un trabajo pequeño que vas a comprobar tú mismo, aquí bastó sin él. Considéralo si otras personas mantendrán el código: todas las entregas con plugin pasaron una revisión independiente, y la candidata dejó pruebas de página repetibles en 12 de 12. No se demostró que acierte en más funciones.
- **¿Exige menos atención?** No se demostró. Los menús de commit desaparecieron, pero 11 de las 12 entregas de la candidata aún terminaron con una propuesta opcional, y escribió 124 mensajes de progreso, frente a 114 con 5.5.0 y 31 sin plugin.
- **¿Resultó más cómoda? ¿Ayudó el PM?** Depende. En la valoración de usabilidad de Fable 5.2, la candidata superó a 5.5.0 en el encargo directo y quedó por debajo con PM. Con PM no se superaron más comprobaciones.
- **¿Cuándo debería preguntarte antes?** Cuando solo tú sabes la respuesta. En un trabajo aparte, nadie había indicado qué formato de archivo acepta el sistema de una tienda. En el encargo directo, las tres configuraciones preguntaron primero y acertaron. Con PM, tanto la configuración sin plugin como la de 5.5.0 dieron por supuesto el formato, y el primer archivo de cada una no se pudo importar; esta candidata preguntó, pero una candidata 5.6 anterior también había fallado al suponerlo. Cada configuración se ejecutó una vez. Incluye ese tipo de datos en tu encargo.

El PM de esta prueba era Codex, que coordinaba en la máquina de pruebas, no el skill público [Codex Dev Team](https://github.com/sd0xdev/codex-dev-team). Te lo recomendamos si quieres probar un reparto similar: una conversación de Codex gestiona el objetivo y la aceptación de varias sesiones de Claude Code. Es opcional y no se midió. Cada proyecto de destino necesita el plugin completo, así que no reproduce las filas sin plugin ([detalles](#opcional-codex-dev-team)).

No se midió el tiempo de ninguna persona real ni se probó un push o un CI reales en GitHub. Dos ejecuciones por trabajo no garantizan que obtengas lo mismo. [Todas las entregas, la candidata que no pasó, método y límites](docs/benchmark-v5-6.md) (en inglés).

<details>
<summary>Rondas anteriores: 5.5.0, 5.4.0 y sin plugin</summary>

**Encargos de una frase, la ronda previa**: los mismos tres trabajos, 24 entregas aparte, con 5.5.0 y sin plugin. Todas superaron las comprobaciones de uso diario y los casos límite, con medias de 99.2 a 100. Fable 5.2 puntuó sobre 10 cuánto cubrían las pruebas los casos límite: 8.0 con plugin, 7.0 sin él y 6.3 sin él pero con PM; la valoración de usabilidad fue más baja con plugin. Tardó unos 7.3 minutos en lugar de 3.6. Estas entregas no entran en la tabla de arriba. [Resultados completos](docs/benchmark-one-line.md) (en inglés).

**Especificaciones detalladas, dos rondas**: Estas rondas usaron otras tareas y otra escala. No compares sus puntuaciones con la tabla de arriba.

Tres tareas, una ejecución por configuración, con Claude Opus 5.6 y una especificación muy detallada. La comparación se completó el 2026-12-27; seis de las 18 entregas proceden de la tanda anterior. El encargo «estilo PM» pide además riesgos, informes de avance, pruebas de lo comprobado y los pasos de revisión que correspondan.

| Encargo | Configuración | Calidad /100 | Casos límite adicionales | Conserva pruebas de página | Lista para entregar | Tiempo total de desarrollo |
|---|---|---:|---:|---:|---:|---:|
| Directo | Sin plugin | 97.29 | 16/18 | 0/3 | 3/3 | 1,785 s |
| Directo | 5.4.0 | 96.16 | 18/18 | 0/3 | **2/3** | 4,449 s |
| Directo | 5.5.0 | 96.73 | 18/18 | 0/3 | 3/3 | 3,267 s |
| Estilo PM | Sin plugin | 96.95 | 16/18 | 0/3 | 3/3 | 2,615 s |
| Estilo PM | 5.4.0 | 97.93 | 18/18 | 3/3 | 3/3 | 6,338 s |
| Estilo PM | 5.5.0 | 96.79 \* | 18/18 | 2/3 | 3/3 | 4,836 s |

\* Una de estas entregas no se pudo puntuar por completo al principio. La media usa una segunda comprobación más estricta aplicada a las 18, en la que se omitieron sus dos pruebas con Chrome. La puntuación de calidad incluye la velocidad y el uso de memoria de los programas terminados; sin ellos, las seis rondan 99.49. La columna de pruebas de página cuenta las que quedaron en el proyecto; la segunda comprobación también omitió 13 pruebas con Chrome de 5.4.0 con el encargo estilo PM.

- **¿Cuándo basta sin plugin?** Cuando la especificación es clara, vas a comprobar el resultado tú mismo y un fallo es fácil de corregir. Las funciones habituales quedaron casi igual, en menos tiempo.
- **¿Cuándo vale la pena pagar la revisión?** Cuando importan las entradas raras pero válidas, o cuando otras personas mantendrán el código. Las ejecuciones con plugin superaron todos los casos límite adicionales; las dos configuraciones sin él fallaron dos cada una. 5.5.0 tardó aproximadamente 1.8 veces lo que tardó la versión sin plugin.
- **Si yo hago de PM, ¿la diferencia ya es pequeña?** En estas ejecuciones, las funciones creadas a partir de una especificación detallada quedaron parecidas, pero con el mismo encargo estilo PM aún variaron los casos límite y las pruebas de página conservadas. Por tanto, no se puede decir que la diferencia sea solo de atención. No se probó con un PM humano ni se midió la atención. El plugin quizá se encargue de parte de los recordatorios y el seguimiento; no se sabe cuánto ahorra.
- **¿Qué empeoró?** Con el encargo directo, 5.5.0 quedó última en una lectura a ciegas aparte, hecha por un modelo: 78.7 sobre 100, frente a 82.3 sin plugin y 83.3 con 5.4.0. En una tarea, un nombre de coche largo hacía que toda la página se desplazara en horizontal en una pantalla estrecha. 5.4.0 entregó una tarea con la revisión de código aún bloqueada.

[Resultados completos de esta ronda](docs/benchmark-v5-5.md) (en inglés) · [La primera ronda, solo 5.4.0](docs/benchmark-v5.md) (en inglés; un PM asignó el trabajo en ambas configuraciones).

</details>

## Por qué v5

**Modelos recomendados: Claude Opus 5.5 o posterior.**

Claude hace el trabajo, Codex lo comprueba y los pasos que no se pueden deshacer los decides tú:

| Quién | Qué hace |
|---|---|
| **Claude** | Planifica y agrupa el trabajo, y elige cuándo revisar y con qué profundidad. Puede apartarse de una regla por defecto si la situación lo pide, y lo explica cuando es importante |
| **Codex** | Revisa de forma independiente: lee el proyecto por su cuenta y no recibe las conclusiones de Claude |
| **El plugin** | Lleva la cuenta de las comprobaciones que faltan para los archivos tal como están ahora y mantiene una lista corta de reglas que la configuración del proyecto no puede relajar. Hay dos hooks de git opcionales que comprueban el commit y el push: `commit-msg`, que instala `/codex-setup init`, y `pre-push`, que activas aparte |
| **Tú** | Push, commit y merge, que apruebas cada vez salvo que un objetivo o una política que hayas fijado, o el punto final que elegiste para la tarea, permita de antemano un commit o un push normal; y los casos enumerados en que el trabajo se detiene y pasa a ti |

Esas reglas fijas se llaman **Anchors**. Cubren la seguridad, los secretos, la integridad de los datos, las operaciones de git destructivas y las comprobaciones obligatorias. Están en `rules/discretion.md`, y los tests fallan si se elimina alguna.

Todo lo que se carga al inicio compite con tu tarea por la atención de Claude. Por eso al inicio solo se carga un núcleo pequeño de reglas; los procedimientos detallados, llamados **contratos**, se leen cuando surge su situación.

<details>
<summary>Qué se carga y cuándo</summary>

| Vía de carga | Qué se carga | Cuándo |
|--------------|--------------|--------|
| **Núcleo de inicio** | `CLAUDE.md` y las 9 reglas del plugin sin frontmatter `paths:`, más tus overrides `*-project.md` sin alcance de ruta | En cada sesión, al iniciar |
| **Reglas por ruta** | `testing.md`, `docs-writing.md`, `docs-numbering.md`, `override-contract.md` y `testing-project.md` | Cuando Claude lee o edita un archivo que coincide |
| **Contratos** | Los procedimientos detallados en `skills/*/references/`: ciclo de review, alcance, autorización de push, testing y documentación | Cuando se reconoce la situación y se lee el contrato; la tabla § Contract Triggers de `CLAUDE.md` asigna nueve situaciones a sus contratos |

- **Si la lectura falla, la acción que gobierna se detiene** en lugar de continuar de memoria. Los contratos se distribuyen con el plugin, así que las reglas copiadas a un proyecto sin él no tienen nada que leer.
- **La coincidencia de ruta es automática; un contrato no.** Se llega a él mediante la tabla de triggers, la referencia en la regla residente, el skill que ejecuta el trabajo o un `procedure_hint` orientativo en los hechos de los recordatorios.
- **El núcleo de inicio tiene un tope.** `test/rules/residency-budget.test.js` mantiene el texto gestionado por el plugin en una instalación nueva renderizada dentro de 50,000 caracteres y 600 líneas. Esto limita cuánto hay que leer; no mide qué tan bien lo sigue el modelo.

</details>

### Novedades de 5.5: menos reglas que leer en el trabajo habitual

Claude resuelve las decisiones reversibles y de bajo riesgo sin preguntar ni dejar un registro de desviación, y sigue avisando cuando una desviación importa. Los contratos largos se leen solo cuando corresponden. Texto de instrucciones que prescribe una ruta habitual, en caracteres:

| Ruta habitual, primera ronda | 5.4.0 | 5.5.0 | Cambio |
|---|---:|---:|---:|
| `/codex-review-fast`: nada fuera de alcance, incierto ni aplazado | 161,202 | 127,550 | −20.9% |
| `/codex-review-doc`: sin división ni exención que juzgar | 83,931 | 75,124 | −10.5% |

Esto mide el texto que se lee. No dice nada de la velocidad ni de la calidad.

## Actualizar

**Actualizar desde una 5.x anterior**: actualiza el plugin y ejecuta `/install-rules --all`. Las reglas que no editaste se actualizan, las que solo editaste tú se conservan, las que cambiaron en ambos lados se consultan, y tus archivos `*-project.md` nunca se reescriben. Detalles: [CHANGELOG.md](CHANGELOG.md#560--ordinary-tasks-deliver-themselves) (en inglés).

**Si tu proyecto tiene copias de los scripts o hooks** en `.claude/scripts/` o `.claude/hooks/`, `/install-rules` no las actualiza. Primero haz una vista previa (no escribe nada), luego una copia de seguridad, y sobrescribe solo lo que hayas decidido reemplazar:

```text
/install-scripts --all --dry-run
/install-hooks --all --dry-run
```

**Antes de una ejecución real**: `--force` reemplaza un script que difiere sin combinar tus cambios. Con o sin esa opción, ambos instaladores también limpian los archivos retirados y quitan sus entradas de la configuración, incluso las de un hook que hayas editado.

**Solo si quieres que las tareas hagan commit por sí mismas**: un commit necesita cuatro scripts en el proyecto, normalmente en `.claude/scripts/`. Un `/project-setup` completo de 5.6 los incluye. Si falta alguno, por ejemplo porque el proyecto se configuró antes o solo tiene el plugin, haz una vista previa con `/install-scripts --skill smart-commit --dry-run` y ejecútalo después sin `--dry-run`. Los scripts que difieren se conservan y se enumeran: resuelve cada uno, sin un `--force` general, y haz un commit aparte con el resultado. Esto no instala ningún hook de git. Si tus tareas terminan sin commit, omite este paso.

<details>
<summary>Pasos completos: vista previa, copia de seguridad, sobrescribir, comprobar</summary>

**Scripts y hooks en tu proyecto**: `/project-setup`, `/install-scripts` e `/install-hooks` dejan copias en `.claude/scripts/` y `.claude/hooks/`, y la mayoría de los skills usan primero esas copias de los scripts; la entrega de tareas y el registro de revisiones usan el script del propio plugin. `/install-rules` no las actualiza, y `/install-scripts --all` omite las que difieren. Si tienes esas copias:

1. **Vista previa.** `/install-scripts --all --dry-run` solo cubre los scripts principales. Por cada skill cuyos scripts instalaste aparte, ejecuta también `/install-scripts --skill <name> --dry-run`. Para los hooks, `/install-hooks --all --dry-run`. La vista previa no escribe nada.
2. **Copia de seguridad.** Copia `.claude/scripts/`, `.claude/hooks/`, `.claude/settings.json` y `.claude/settings.local.json` a un lugar privado fuera del repositorio. No te fíes solo de un commit: `.claude/settings.local.json` contiene ajustes personales y no debe estar en el control de versiones, y los archivos ignorados quedarían fuera.
3. **Sobrescribe solo lo que hayas decidido reemplazar.** `--force` reemplaza un script que difiere sin combinar tus cambios. Usa `/install-scripts <script> --force` para scripts sueltos, `/install-scripts --all --force` para todos los principales y `/install-scripts --skill <name> --force` para los de un skill. `/install-hooks --all` pregunta por cada hook que difiere.
4. **Comprueba.** Repite las vistas previas: solo deberían diferir los archivos que decidiste conservar. `node .claude/scripts/review-state.js delivery --format=json` sirve como prueba rápida adicional, pero solo demuestra que este script reconoce el comando `delivery` de 5.6.

Cada ejecución real de cualquiera de los dos instaladores, con o sin `--force`, limpia primero una lista fija de archivos retirados. Quita sus entradas de tus archivos de configuración, incluso las de un hook que hayas editado, y también el antiguo ajuste `STOP_GUARD_MODE`. Solo elimina un script o hook retirado si el registro de instalación indica que no se modificó; si no, deja el archivo en su sitio. Si hay registro de instalación, también elimina los archivos de estado que creaban los hooks antiguos. No busca ningún otro archivo obsoleto.

</details>

**Tu `.claude/CLAUDE.md`**: el instalador solo actualiza sus referencias a reglas. Compara el resto con el `CLAUDE.template.md` del plugin, empezando por § Contract Triggers y la regla 4 de Development Rules: versiones 5.x posteriores cambiaron ambas, y con la regla 4 antigua la opción de Draft PR contradice las instrucciones de tu propio proyecto.

<a id="por-qué-v4"></a><a id="novedades-en-44"></a>

### Versiones anteriores: actualización e historia

**Desde 4.x o anterior, o si tu `.claude/CLAUDE.md` no tiene § Contract Triggers**: `/install-rules --all` no basta por sí solo, porque no añade esa tabla. Copia también § Contract Triggers del `CLAUDE.template.md` del plugin; sin ella, Claude puede pasar por alto los procedimientos detallados. Consulta [los pasos completos](docs/archive/v4.md#actualizar-desde-4x-o-anterior). La historia de v4, incluido lo que cambió en 4.4, está en el [archivo](docs/archive/v4.md#por-qué-v4).

## Cómo funciona

```mermaid
flowchart LR
    P["🎯 Plan"] --> B["🔨 Build"]
    B --> G["🛡️ Gate"]
    G --> S["🚀 Ship"]

    P -.- P1["/codex-brainstorm<br/>/feasibility-study<br/>/tech-spec"]
    B -.- B1["/feature-dev<br/>/bug-fix<br/>/codex-implement"]
    G -.- G1["/codex-review-fast<br/>/precommit<br/>/codex-test-review"]
    S -.- S1["/smart-commit<br/>/push-ci<br/>/create-pr<br/>/pr-review"]
```

Todo orbita alrededor de una sola regla — el **terminal completion invariant** (invariante de terminación): el trabajo sobre un cambio solo puede declararse completo cuando todo gate que su clase de cambio requiere ha pasado *después de la última edición en esa clase*. Las ediciones de código requieren un review independiente — de Codex por defecto, o de un reviewer de respaldo consciente del contrato y validado cuando Codex no está disponible — y luego `/precommit`; los docs `.md` requieren `/codex-review-doc`. Cuándo ejecutarlos, cómo agrupar las ediciones y con qué profundidad revisar son decisiones del modelo — el invariante restringe el estado final, no la coreografía.

Los hooks reportan **hechos, no órdenes**: imprimen recordatorios y una línea de hechos `[AUTO_LOOP_STATE]` (clase de cambio, estado de veredicto por plano) y el modelo es dueño de la decisión. Qué bloquea lo decide el tier (`fast` P0 · `standard` P0/P1 · `thorough` P0/P1/P2); los hallazgos por debajo de esa línea se registran y el bucle continúa en lugar de abrir otra ronda. Si las rondas de revisión dejan de cerrar hallazgos, el bucle se autodiagnostica y hace un ajuste acotado, y los casos indicados pasan a ti: consulta [Review por tiers](#funcionalidad-destacada-review-por-tiers).

No hay modo de enforcement: todo hook de la capa de review es un recordatorio que sale con 0. El informe del reviewer es lo que establece el veredicto. El modelo anota los veredictos de código y documentos con `review-state.js note <plane> <pass|fail>`, usando el script del propio plugin; `/precommit` anota su propio resultado. Solo un `pass` anotado para el contenido actual de los archivos retira el recordatorio: un `fail` lo mantiene, y una edición posterior lo hace volver. Un veredicto sin anotar sigue en pie — solo mantiene vivo su recordatorio —, y la manera honesta de silenciar un recordatorio es ejecutar el gate y anotar el resultado. Los guards fuera de la capa de review conservan su fuerza: pre-edit-guard sigue bloqueando las ediciones de rutas sensibles (con `jq` disponible; sin jq, el guard no se activa), y los guards a nivel de git instalados siguen siendo duros (commit-msg-guard mediante `/codex-setup init`, pre-push-gate opt-in).

Un segundo reviewer está disponible vía `/codex-review-branch --dual` y viene desactivado por defecto. Ver [docs/hooks.md](docs/hooks.md) para detalles de hooks y dependencias.

<details>
<summary>Detalle: Diagrama de secuencia del bucle de review</summary>

```mermaid
sequenceDiagram
    participant D as Developer
    participant C as Claude
    participant X as Codex exec
    participant H as Hooks

    D->>C: Edit code
    H->>H: Reminder state re-opens (digest changed)
    C->>X: Codex review (sandbox, researches repo itself)
    X-->>C: Findings + gate sentinel
    C->>C: note the verdict (review-state.js)
    C->>C: Gate on the tier's blocking severity

    alt Blocking findings
        C->>C: Fix them (sub-threshold: stays in the report)
        alt Umbral R-a (3 replies; override 2–6) o desbordamiento de contexto R-b
            C->>X: Nuevo primer dispatch en un thread nuevo (la baseline congelada viaja con él)
            X-->>C: Informe nuevo
            C->>C: Reconciliar los findings antiguos con el informe nuevo y re-derivar el gate
            C->>C: Registrar [THREAD_ROTATED] (old → new threadId)
        else Bajo el umbral
            C->>X: codex exec resume <threadId>
            X-->>C: Re-verificación
        end
        Note over C,X: La rotación conserva la scope baseline congelada; las rachas de stall y los topes de rondas no se reinician
    end

    C->>C: /precommit (auto)
    C-->>D: ✅ All gates passed

    Note over H: Stop: owed gates re-reminded — never blocked
```

</details>

## Tracks de workflow

| Workflow | Comandos | Gate | Estado |
|----------|----------|------|--------|
| Funcionalidad | `/feature-dev` → `/verify` → `/codex-test-review` → `/codex-review-fast` → `/precommit` | ✅/⛔ | Recordatorio ligado al digest (veredictos anotados) |
| Bug Fix | `/issue-analyze` → `/bug-fix` → `/verify` → `/codex-test-review` → `/codex-review-fast` → `/precommit` | ✅/⛔ | Recordatorio ligado al digest (veredictos anotados) |
| Auto-Loop | Edición de código → `/codex-review-fast` → `/precommit` | ✅/⛔ | Recordatorio ligado al digest (veredictos anotados) |
| Doc Review | Edición `.md` → `/codex-review-doc` | ✅/⛔ | Recordatorio ligado al digest (veredictos anotados) |
| Planificación | `/codex-brainstorm` → `/feasibility-study` → `/tech-spec` | — | — |
| Onboarding | `/project-setup` → `/repo-intake` | — | — |

<details>
<summary>Visual: Diagramas de flujo de workflows</summary>

```mermaid
flowchart TD
    subgraph feat ["🔨 Feature Development"]
        F1["/feature-dev"] --> F2["Code + Tests"]
        F2 --> F3["/verify"]
        F3 --> FT["/codex-test-review"]
        FT --> F4["/codex-review-fast"]
        F4 --> F5["/precommit"]
        F5 --> F6["/update-docs"]
    end

    subgraph fix ["🐛 Bug Fix"]
        B1["/issue-analyze"] --> B2["/bug-fix"]
        B2 --> B3["Fix + Regression test"]
        B3 --> B4["/verify"]
        B4 --> BT["/codex-test-review"]
        BT --> B5["/codex-review-fast"]
        B5 --> B6["/precommit"]
    end

    subgraph docs ["📝 Docs Only"]
        D1["Edit .md"] --> D2["/codex-review-doc"]
        D2 --> D3["Done"]
    end

    subgraph plan ["🎯 Planning"]
        P1["/codex-brainstorm"] --> P2["/feasibility-study"]
        P2 --> P3["/tech-spec"]
        P3 --> P4["/codex-architect"]
        P4 --> P5["Implementation ready"]
    end

    subgraph ops ["⚙️ Operations"]
        O1["/project-setup"] --> O2["/repo-intake"]
        O2 --> O3["Develop"]
        O3 --> O4["/project-audit"]
        O3 --> O7["/best-practices"]
        O3 --> O5["/risk-assess"]
        O4 --> O6["/next-step --go"]
        O5 --> O6
        O7 --> O6
    end
```

</details>

## Guía Práctica (Cookbook)

Escenarios reales que muestran qué habilidades combinar y en qué orden.

| Escenario | Flujo | Documentación |
|-----------|-------|------|
| Primer día en un repositorio | `/project-setup` → `/repo-intake` → `/next-step` | [→](docs/cookbook/first-day.md) |
| Implementar una nueva funcionalidad | `/feature-dev` → `/verify` → `/codex-test-review` → `/codex-review-fast` → `/precommit` | [→](docs/cookbook/new-feature.md) |
| Resolver comentarios de review de PR | `/load-pr-review` → corregir → `/codex-review-fast` → `/precommit` → `/push-ci` | [→](docs/cookbook/pr-review-comments.md) |
| Revisión de seguridad pre-merge | `/codex-security` → `/dep-audit` → `/risk-assess` → `/pre-pr-audit` | [→](docs/cookbook/security-pre-merge.md) |
| **Destacado:** Validar dirección | `/deep-research` → `/best-practices` → `/feasibility-study` → `/codex-brainstorm` | [→](docs/cookbook/validate-direction.md) |
| **Destacado:** Diseño adversarial | `/codex-brainstorm` (debate adversarial) → `/codex-architect` | [→](docs/cookbook/adversarial-design.md) |

[Los 10 escenarios →](docs/cookbook/)

## Funcionalidad destacada: Review por tiers

Un solo reviewer — Codex — por defecto en todas partes. El **tier** decide cuánto rigor recibe un cambio, y qué tan grave debe ser un hallazgo para reabrir el bucle:

| Tier | Para | Bloquea en | Tope de rondas |
|------|------|-----------|----------------|
| `fast` | Documentación, configuración, ediciones pequeñas de bajo riesgo | P0 | 6 |
| `standard` **(por defecto)** | Funcionalidades y correcciones ordinarias | P0, P1 | 15 |
| `thorough` | Seguridad, integridad de datos, releases, API pública | P0, P1, P2 | 30 |

El tier configurado es una línea base, no un techo — el modelo escala cuando el cambio lo amerita, y los cambios de seguridad o de integridad de datos siempre se revisan en `thorough` sea cual sea la configuración.

**80 es nota de aprobado.** Los hallazgos por debajo del umbral de bloqueo del tier se quedan en el informe de review y el bucle avanza a `/precommit` — no se debe ninguna pasada de correcciones ni ronda extra de review. Atender uno pequeño que valga la pena es decisión del modelo, y la edición se revisa de nuevo como cualquier otra. `/codex-review-branch` los retoma cuando el cambio se revise en profundidad.

Los topes de rondas de arriba son deliberadamente holgados, porque **un tope no distingue un bucle que converge de uno que da vueltas**: detiene a ambos en el mismo número. Lo que sí los distingue es la evidencia: tres rondas de revisión consecutivas que no cierran ningún hallazgo — el modelo nombra lo que sigue abierto y `review-state.js loop` cuenta, normalmente muchas rondas antes del tope — disparan el diagnóstico de abajo. El tope queda como red de seguridad ante un bucle desbocado.

Los topes son valores por defecto; un `## Max Rounds` del proyecto (3–50) los reemplaza. El modelo diagnostica la causa y hace un ajuste acotado en cada estancamiento, en un punto de control único en la ronda 10 y la primera vez que alcanza el tope. **Te cede la decisión** en el cuarto estancamiento o la segunda vez que alcanza el tope con el mismo cambio, en cualquiera de esos puntos si el cambio afecta a la seguridad o la integridad de datos, y cuando la causa es la arquitectura o un requisito ambiguo. Los cambios a nivel de arquitectura, la eliminación de funcionalidades y tu petición de parar te ceden la decisión en cualquier momento. Detalles: [`loop-diagnostics.md`](skills/codex-code-review/references/loop-diagnostics.md).

Un segundo reviewer está disponible vía `/codex-review-branch --dual` y está **desactivado salvo que se pase el flag** — ejecuta una segunda revisión en paralelo. Eso consume más tokens, y el tiempo adicional depende del reviewer más lento y de combinar los hallazgos. Vale la pena en un release o una revisión de seguridad, no en una corrección corriente. Bajo `--dual`, los hallazgos se normalizan por severidad, se deduplican (archivo + clave de issue, tolerancia ±5 líneas) y se atribuyen por fuente.

Gate: `✅ Ready` o `⛔ Blocked` — señales de la capa de comportamiento sobre las que actúa el modelo; el veredicto se anota en el estado de recordatorio.

## Contenido

<!-- BEGIN:WHATS-INCLUDED-COUNT -->
| Categoría | Cantidad | Ejemplos |
|-----------|----------|----------|
| Skills | 103 public (103 bundled) | `/project-setup`, `/codex-review-fast`, `/verify`, `/smart-commit`, `/deep-research` |
| Agents | 16 | strict-reviewer, verify-app, coverage-analyst, architecture-designer |
| Hooks | 7 | pre-edit-guard, pre-bash-codex-launch-guard, auto-format, stop reminder, post-compact-auto-loop, post-skill-auto-loop, user-prompt-review-guard |
| Rules | 16 | auto-loop, auto-loop-project, codex-invocation, scope-discipline, security, testing, git-workflow, self-improvement, context-management |
| Scripts | 28 | precommit runner, verify runner, review-state CLI, dep audit, namespace hint, skill runner, commit-msg guard, pre-push gate, protected-branch resolver, build-codex-artifacts, resolve-feature (node entrypoint + shell shim + CLI), classify-docs, detect-scope, migration-audit, migrate-hook-lightweighting, security-redact, readme-catalog, check-doc-links, resolve-review-profile, instruction-budget, codex-exec adapter, jira entry, CI readback |
<!-- END:WHATS-INCLUDED-COUNT -->

### Mínimo consumo de context

El núcleo de inicio gestionado por el plugin en una instalación nueva renderizada mide **49,922 caracteres / 591 líneas** en 5.5.0, y `test/rules/residency-budget.test.js` lo mantiene en ≤ 50,000 / 600 — [Por qué v5](#por-qué-v5) describe qué contiene. Las reglas por ruta, los contratos, el cuerpo de los skills y los agents se cargan solo cuando se usan.

Para medir tu propio proyecto — tu `CLAUDE.md`, tus overrides y la parte del plugin juntos — ejecuta `/claude-health --scope budget`. Reproduce en caracteres el cómputo de inicio de Claude Code (medido en 2.1.281); los límites con los que compara son estimaciones que dependen del modelo, no un recuento de tokens en vivo.

## Referencia de Skills

<!-- BEGIN:ESSENTIAL-SKILLS -->
| Skill | Cuándo usar |
|-------|-------------|
| `/project-setup` | Configuración inicial del proyecto |
| `/bug-fix` | Corregir bugs y resolver issues |
| `/feature-dev` | Implementar funcionalidades de principio a fin |
| `/smart-commit` | Hacer commit con agrupación inteligente |
| `/push-ci` | Push de código y monitoreo de CI |
| `/create-pr` | Crear pull requests en GitHub |
| `/codex-review-fast` | Review rápido de código (solo diff) |
| `/codex-review-doc` | Revisar cambios en documentación |
| `/codex-security` | Auditoría de seguridad OWASP Top 10 |
| `/verify` | Ejecutar la cadena de verificación completa |
| `/precommit` | Quality gate pre-commit (lint + build + test) |
| `/precommit-fast` | precommit rápido (lint + test, sin build) |
| `/codex-brainstorm` | Brainstorming adversarial (debate hasta que no haya objeciones nuevas o se alcance el límite de rondas) |
| `/tech-spec` | Escribir especificaciones técnicas |
| `/pr-review` | Self-review de PR antes de merge |
<!-- END:ESSENTIAL-SKILLS -->

<!-- BEGIN:FULL-CATALOG -->
<details>
<summary>Las 103 public skills</summary>

### Desarrollo (37)

| Skill | Descripción |
|-------|-------------|
| `/agentctl-setup` | Instala y configura el mod opcional agentctl (alcance de tarea, rechazo antes de ejecutar, evidencia que caduca, traspaso sin modelo). |
| `/ask` | Q&A con reconocimiento de contexto. Recopila automáticamente información contextual. |
| `/bug-fix` | Bug fix workflow. |
| `/bump-version` | Bump package and plugin version in sync. |
| `/code-explore` | Pure Claude code investigation. |
| `/code-investigate` | Dual-perspective code investigation. |
| `/codex-architect` | Codex architecture consulting. |
| `/codex-implement` | Implement features via Codex exec. |
| `/codex-setup` | Initialize sd0x-dev-flow infrastructure for Codex CLI and other non-Claude agents. |
| `/create-pr` | Create or update GitHub PR with gh CLI. |
| `/debug` | Interactive debugging workflow with hypothesis-driven probe loop. |
| `/deep-explore` | Multi-wave parallel code exploration orchestrator. |
| `/deploy-flow` | Run the release flow a project declares in rules/git-workflow-project.md § Deploy Workflow: its git merge steps, and ... |
| `/epic-merge` | Squash-merge secuencial de cadenas de PRs apiladas en una epic branch. |
| `/feature-dev` | Feature development workflow. |
| `/feature-verify` | Feature verification (READ-ONLY, P0-P5). |
| `/gh-stack` | Native stacked pull requests through the github/gh-stack extension. |
| `/git-investigate` | Git history investigation. |
| `/git-profile` | Git identity and GPG signing profile manager. |
| `/install-hooks` | Install plugin hooks into project .claude/ for persistent use without plugin loaded |
| `/install-rules` | Install plugin rules into project .claude/rules/ for persistent use without plugin loaded |
| `/install-scripts` | Install plugin runner scripts into project .claude/scripts/ for persistent use without plugin loaded |
| `/issue-analyze` | GitHub Issue and PR review thread deep analysis with Codex blind verdict. |
| `/jira` | Jira integration — view issues, generate branches, create tickets, transition status. |
| `/load-pr-review` | Load GitHub PR review comments into AI session — analyze, triage, plan. |
| `/merge-prep` | Pre-merge analysis and preparation. |
| `/next-step` | Change-aware next step advisor. |
| `/post-dev-test` | Post-development test completion. |
| `/pr-artifact` | List, preview and publish GitHub PR verification reports, walkthroughs, review summaries and visual diffs |
| `/pr-comment` | Post friendly review comments to a GitHub PR — prepare locally, preview, then submit as atomic review. |
| `/project-setup` | Project configuration initialization. |
| `/push-ci` | Push to remote and monitor CI. |
| `/remind` | Lightweight model correction with context-aware rule loading. |
| `/repo-intake` | Project initialization inventory (one-time). |
| `/smart-commit` | Smart batch commit. |
| `/smart-rebase` | Smart partial rebase for squash-merge repositories. |
| `/watch-ci` | Monitor GitHub Actions CI runs until completion. |

### Revisión (Codex exec) (15)

| Skill | Descripción | Soporte de loop |
|-------|-------------|-----------------|
| `/codex-cli-review` | Code review via Codex CLI with full disk access. | - |
| `/codex-code-review` | Code review using Codex exec. | - |
| `/codex-explain` | Explain complex code via Codex exec. | - |
| `/codex-review` | Full second-opinion using Codex exec (with lint:fix + build). | `--continue <threadId>` |
| `/codex-review-branch` | Fully automated review of an entire feature branch using Codex exec | - |
| `/codex-review-doc` | Review documents using Codex exec. | `--continue <threadId>` |
| `/codex-review-fast` | Quick second-opinion using Codex exec (diff only, no tests). | `--continue <threadId>` |
| `/codex-security` | OWASP Top 10 security review using Codex exec. | `--continue <threadId>` |
| `/codex-test-gen` | Generate unit tests for specified functions using Codex exec | - |
| `/codex-test-review` | Review test case sufficiency using Codex exec, suggest additional edge cases. | `--continue <threadId>` |
| `/doc-review` | Document review via Codex exec. | - |
| `/plan-review` | Pre-ExitPlanMode adversarial plan review loop via Codex exec. | - |
| `/security-review` | Security review via Codex exec. | - |
| `/seek-verdict` | Independent second-opinion verification for any finding. | - |
| `/test-review` | Test coverage review via Codex exec. | - |

### Verificación (13)

| Skill | Descripción |
|-------|-------------|
| `/best-practices` | Industry best practices conformance audit with mandatory adversarial debate. |
| `/check-coverage` | Comprehensive assessment of Unit / Integration / E2E three-layer test coverage, identify gaps and provide actionable ... |
| `/dep-audit` | Audit dependency security risks |
| `/dev-security-audit` | Comprehensive developer workstation security audit — scans for exposed credentials, compromised application data, per... |
| `/necessity-audit` | Necessity audit for over-designed spec elements. |
| `/pre-pr-audit` | Pre-PR confidence audit with 5-dimension scoring. |
| `/precommit` | Pre-commit checks — lint:fix -> build -> test |
| `/precommit-fast` | Quick pre-commit checks — lint:fix -> test |
| `/project-audit` | Project health audit with deterministic scoring. |
| `/risk-assess` | Uncommitted code risk assessment with breaking change detection, blast radius analysis, and scope metrics. |
| `/test-deep` | Context-aware test orchestration. |
| `/test-health` | Holistic test coverage measurement. |
| `/verify` | Verification loop — lint -> typecheck -> unit -> integration -> e2e |

### Planificación (17)

| Skill | Descripción |
|-------|-------------|
| `/architecture` | Architecture design and documentation. |
| `/codex-brainstorm` | Adversarial brainstorming via Claude+Codex debate. |
| `/deep-analyze` | Deep-dive analysis of an initial proposal — research code implementation, produce an actionable roadmap and alternatives |
| `/deep-research` | Universal multi-source research orchestration. |
| `/feasibility-study` | Feasibility analysis from first principles. |
| `/fp-brief` | First-principles briefing from technical documents. |
| `/orchestrate` | Agent-driven workflow orchestration (v1 report-only). |
| `/post-dev-recap` | Post-development recap wrapper. |
| `/project-brief` | Convert a technical spec into a PM/CTO-readable executive summary. |
| `/recap-ask` | Interactive Q&A over an existing recap document. |
| `/recap-doc` | Post-development recap document generator. |
| `/req-analyze` | Requirements analysis — problem decomposition, stakeholder scan, requirement structuring. |
| `/request-tracking` | Request tracking knowledge base. |
| `/review-spec` | Review technical spec documents from completeness, feasibility, risk, and code consistency perspectives. |
| `/tech-brief` | Technical briefing for developer sharing. |
| `/tech-spec` | Tech spec generation and review. |
| `/ui-first-principles` | First-principles UI/IA reasoning: turns a `<scenario>` + API field set into JTBD analysis, principle-anchored field-p... |

### Documentación y Herramientas (21)

| Skill | Descripción |
|-------|-------------|
| `/adr` | Write an Architecture Decision Record (ADR) for a feature — Context / Decision / Status / Consequences / Alternatives... |
| `/claude-health` | Claude Code config health check + plugin sync. |
| `/contract-decode` | EVM contract error and calldata decoder. |
| `/create-request` | Create, update, or scan per-task request tickets for progress tracking. |
| `/de-ai-flavor` | Remove AI artifacts from documents. |
| `/doc-refactor` | Refactor documents — simplify without losing information, visualize flows with sequenceDiagram. |
| `/generate-runner` | Generate a customized precommit runner for any ecosystem. |
| `/obsidian-cli` | Obsidian vault integration via official CLI. |
| `/op-session` | Initialize 1Password CLI session for Claude Code. |
| `/portfolio` | Portfolio system knowledge base. |
| `/pr-review` | PR self-review — review changes, produce checklist, update rules |
| `/pr-summary` | List open PRs, filter automation PRs, group by ticket ID, format as Markdown. |
| `/refactor` | Multi-target refactoring orchestrator. |
| `/runbook` | Generate/update feature release runbook |
| `/safe-remove` | Safely remove plugin assets (skill/agent/rule/script/hook) with dependency detection and reference cleanup. |
| `/sharingan` | Replicate knowledge from any source as sd0x-dev-flow skill definition. |
| `/simplify` | Wrap-up refactoring — simplify code, eliminate duplication, preserve behavior |
| `/skill-health-check` | Validate skill quality against routing, progressive loading, and verification criteria. |
| `/statusline-config` | Customize Claude Code statusline. |
| `/update-docs` | Research current code state then update corresponding docs, ensuring docs stay in sync with code. |
| `/zh-tw` | Rewrite the previous reply in Traditional Chinese |

</details>
<!-- END:FULL-CATALOG -->

## Reglas & Hooks

16 reglas + 7 hooks. Las reglas son contratos por tiers: de los 13 archivos de reglas gestionados por el plugin, `discretion.md` resuelve cada instrucción de los otros 12 a exactamente uno de Anchor / Default / Guidance, y los 3 archivos de override propiedad del usuario se resuelven Anchor-first bajo sus reglas padre. Nueve reglas del plugin se cargan al inicio y cuatro cuando se lee un archivo que coincide; los procedimientos detallados viven en contratos que se leen bajo demanda ([Por qué v5](#por-qué-v5), [docs/rules.md](docs/rules.md)). El conjunto de hooks consta de cuatro hooks de recordatorio consultivos más un auto-formateador y dos guards bloqueantes. Los roles de recordatorio difieren por hook: los hooks de Stop y post-compact renderizan recordatorios de gates pendientes a partir del estado ligado al digest (`review-state.js`), el hook de prompt imprime la línea de hechos `[AUTO_LOOP_STATE]`, el hook post-skill imprime una línea estática con el orden de gates, y el hook post-compact además re-inyecta la línea base de git tras la compactación; la capa de review nunca bloquea — pre-edit-guard sigue bloqueando las ediciones de rutas sensibles (un guard de seguridad; requiere `jq` y sin jq no se activa), pre-bash-codex-launch-guard bloquea un Codex dispatch lanzado con su progreso desviado del panel de tareas, y los gates duros viven a nivel de git (commit-msg-guard, instalado por `/codex-setup init`; pre-push-gate, opt-in).

**Qué ejecuta el plugin y a dónde se conecta.** Las skills de revisión invocan la [CLI de Codex](https://github.com/openai/codex), que envía a OpenAI, según tu propia configuración de Codex, cada prompt de revisión y los archivos del repositorio que Codex lee en su sandbox de solo lectura. Las skills de git y CI invocan `gh`, que se conecta a GitHub para pull requests, ejecuciones de CI y la extensión `gh stack`; un push solo se ejecuta tras tu aprobación en cada uso, bajo Goal publish para un goal que tú fijaste, o bajo Task publish si elegiste que las tareas terminen en un Draft PR. `/deep-research` y otras skills de investigación descargan páginas web. Los hooks ejecutan localmente los scripts de shell y Node del propio plugin, y el formateador post-edit ejecuta `prettier` solo si el proyecto lo tiene en `node_modules/.bin`, o tiene un archivo de configuración de Prettier y hay un `prettier` en el `PATH` — ningún hook descarga nada.

**Margen de cierre al llegar al límite de uso.** Cuando una suscripción de Claude alcanza su límite de uso a mitad de una tarea, las versiones recientes de Claude Code pueden darle a Claude un pequeño margen para llegar a un punto de parada. Eso ayuda a que un cambio termine en un estado limpio, pero no cierra ningún gate: una revisión o un `/precommit` pendientes siguen pendientes, y el recordatorio del hook Stop puede no aparecer durante ese margen, así que consulta `review-state.js check` o la siguiente línea `[AUTO_LOOP_STATE]` antes de dar el trabajo por terminado. Es un comportamiento del host, documentado aquí y no probado por este repositorio.

> **Personalización**: Edita `auto-loop-project.md` para sobrescribir el comportamiento de auto-loop por proyecto. Las actualizaciones del plugin no conflictuarán — ver [Rule Override Pattern](docs/features/rule-override-pattern/2-tech-spec.md).

Para la referencia completa de reglas, hooks y variables de entorno, consulta [docs/rules.md](docs/rules.md) y [docs/hooks.md](docs/hooks.md).

## Personalización

Ejecuta `/project-setup` para autodetectar y configurar todos los placeholders, o edita `.claude/CLAUDE.md` manualmente:

| Placeholder | Descripción | Ejemplo |
|-------------|-------------|---------|
| `{PROJECT_NAME}` | Nombre del proyecto | my-app |
| `{FRAMEWORK}` | Framework | MidwayJS 3.x, NestJS, Express |
| `{CONFIG_FILE}` | Archivo de config principal | src/configuration.ts |
| `{BOOTSTRAP_FILE}` | Entry de bootstrap | bootstrap.js, main.ts |
| `{DATABASE}` | Base de datos | MongoDB, PostgreSQL |
| `{TEST_COMMAND}` | Comando de tests | yarn test:unit |
| `{LINT_FIX_COMMAND}` | Auto-fix de lint | yarn lint:fix |
| `{BUILD_COMMAND}` | Comando de build | yarn build |
| `{TYPECHECK_COMMAND}` | Type checking | yarn typecheck |

Los overrides se resuelven **Anchor-first**: los archivos de override propiedad del usuario (`auto-loop-project.md`, `testing-project.md`, `git-workflow-project.md`) personalizan solo el comportamiento de tier Default y Guidance — ningún override de proyecto puede degradar una entrada del Anchor Register, y un intento se reporta como conflicto en lugar de aceptarse.

## Demostración: Investigación Multi-Agente

Ejecuta `/deep-research` para orquestar 2-3 agentes de investigación en paralelo a través de fuentes web, codebase y conocimiento de la comunidad — con síntesis de claim registry y debate adversarial condicional.

| Característica | Detalles |
|----------------|----------|
| Agentes | 2-3 en paralelo (web + code + community) |
| Síntesis | Claim registry con detección de consenso |
| Validación | Debate condicional /codex-brainstorm |
| Scoring | Modelo de completitud de 4 señales |

[Documentación completa](docs/features/deep-research/)

## Opcional: Agent Control Plane (`agentctl`)

Entrega una tarea a Claude y aléjate; cuando vuelves, tres preguntas — `agentctl` las responde dentro de una sola session de Claude Code. Es un plugin aparte y opt-in (`mods/agentctl/`): **instalar sd0x-dev-flow nunca lo instala**. Ejecuta `/agentctl-setup` para instalarlo y luego escribe lo que estás haciendo — `/agentctl añadir una prueba de login` — y pulsa Enter sobre la solicitud que aparece en tu cuadro de prompt: Claude redacta el alcance y Tab + Enter lo acepta. `/feature-dev`, `/bug-fix` y `/refactor` te ofrecen el mismo borrador para cada task.

| Pregunta | Qué hace |
|---|---|
| ¿Se mantuvo dentro del alcance? | Claude redacta el alcance a partir del ticket (rutas de edición, checks, aceptación); el mod lo previsualiza y lo vincula solo cuando **tú** escribes `/agentctl accept`. Un `git push`, `gh pr merge` o escritura en production directos son **rechazados antes de ejecutarse**, incluso sin ningún task; también lo es una edición fuera de los directorios aceptados. Lo que el mod no puede clasificar pasa al propio prompt de permisos de Claude Code o al auto mode — que lee cada tool call, no lo que ejecuta un script por dentro |
| ¿Es cierto que "los tests pasan"? | Una ejecución de tests se registra con una huella Git del árbol; un cambio posterior en un archivo tracked o untracked la muestra como **obsoleta (stale)** en 30 s, no como "pasada". Los archivos ignorados, el contenido de submódulos y el entorno quedan fuera de la huella |
| ¿Dónde va y tengo que intervenir? | Una band de una línea sobre el prompt, `/agentctl` para el detalle, `/agentctl handoff` para un hand-over construido a partir de registros, sin llamar a ningún modelo |

![agentctl en una session de Claude Code: un git push rechazado antes de ejecutarse, un test pasado que queda obsoleto tras una edición, y la band sobre el prompt](docs/assets/agentctl-preview.svg)

```mermaid
flowchart LR
    C([Claude]) -- "drafts a proposal" --> F["proposal file<br/>outside the worktree"]
    F --> V["preview + digest"]
    U([You]) -- "/agentctl accept" --> V
    V --> S[("$.store<br/>task · binding · session<br/>keyed per worktree")]
    C -- tool call --> P{"tool.call<br/>classify"}
    S --> P
    P -- forbidden --> R["refused, rule named"]
    P -- unclassified --> H
    P -- allowed --> E1["Git fingerprint<br/>before a check"]
    E1 --> H["host permission path<br/>tool.check · never weakens a deny"]
    H -- runs if permitted --> E2["Git fingerprint<br/>after"]
    E2 --> S
    S --> B["band · /agentctl · handoff"]
    G["review-state.js"] -. read only .-> B
    B --> U
```

| Costo | Cuándo | Tamaño |
|---|---|---|
| Entrada de `/agentctl-setup` en el listado | en cada session (solo nombre + descripción) | ≈ 60 tokens |
| Cuerpo de `/agentctl-setup` | solo cuando tú o Claude lo invocan; en ese turno corre en **Sonnet** (`model: sonnet`) | ≈ 2.2k tokens |
| En `/feature-dev`, `/bug-fix`, `/refactor` | la sección opcional, más una línea `status` por task | ≈ 180 tokens; la referencia de redacción (≈ 850) y una vista previa de la propuesta solo cuando el mod está instalado y dices que sí |
| Un rechazo | por cada llamada rechazada, como tool result | ≈ 25 tokens |
| Respuestas de `/agentctl …` | solo cuando las ejecutas — Claude lee la salida del comando | típico ≈ 200–400 tokens; un hand-over tiene un tope de 16.384 caracteres (UTF-16 code units); sus tokens dependen del idioma |
| El mod en sí | nunca llama a un modelo; la band, la vista previa de la propuesta y el hand-over al reabrir no se envían a Claude | 0 |

Es un control y una visualización, **no un límite de seguridad** — production sigue protegido por tus credenciales. Diseño y tests: [docs/features/agent-control-plane-mod/](docs/features/agent-control-plane-mod/) ·
[mods/agentctl/README.md](mods/agentctl/README.md).

## Opcional: Codex Dev Team

[Codex Dev Team](https://github.com/sd0xdev/codex-dev-team) es un skill público e independiente de Codex para dirigir sesiones de Claude Code desde una sola conversación de Codex. Se invoca en Codex como `$codex-dev-team`. Codex gestiona el objetivo, el alcance y la aceptación según escenarios de uso; Claude elige cómo hacerlo y usa este plugin para implementar, probar y revisar.

Es opcional, e instalar sd0x-dev-flow nunca lo instala. Si lo usas, **cada proyecto de destino necesita este harness**: instala allí el plugin de Claude Code y ejecuta `/project-setup`. La instalación de solo skills con `npx skills add` no basta.

## Lo que hace este harness

> [Harness engineering](https://martinfowler.com/articles/exploring-gen-ai/harness-engineering.html) es la disciplina de diseñar todo lo que rodea al LLM — tool loops, gestión de contexto, hooks, state machines, capas de seguridad — en lugar de entrenar el modelo en sí. Mitchell Hashimoto acuñó el término en febrero de 2026; [Anthropic engineering](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) y [Martin Fowler](https://martinfowler.com/articles/exploring-gen-ai/harness-engineering.html) han publicado al respecto; [arXiv 2603.05344](https://arxiv.org/html/2603.05344v1) lo formaliza.

sd0x-dev-flow es una reference implementation. Cada fila de la tabla mapea un subproblema canónico de harness a código concreto que puedes estudiar:

| # | Subproblema de harness | Implementación en sd0x-dev-flow | Evidencia de código |
|---|------------------------|--------------------------------|---------------------|
| 1 | **Tool loop control** | Invariante de terminación (terminal completion invariant) — todo gate que una clase de cambio requiere debe pasar después de la última edición; el modelo elige cuándo y cómo ejecutarlos | [`rules/auto-loop.md`](rules/auto-loop.md) + [`scripts/review-state.js`](scripts/review-state.js) |
| 2 | **Digest-bound reminder state** | Los veredictos de código y documentos los anota el modelo (`review-state.js note <plane> <pass\|fail>`) y el resultado de precommit, su runner; todos quedan ligados al digest del árbol — una edición reabre el recordatorio de su plano porque el digest cambió; los sentinels de gate (`✅ Ready` / `## Overall: ✅ PASS`) siguen siendo señales de la capa de comportamiento | [`scripts/review-state.js`](scripts/review-state.js) + [`rules/auto-loop.md`](rules/auto-loop.md) (§ Gate Sentinels, § Enforcement) |
| 3 | **Context recovery across compaction** | Línea base de git (rama + archivos sin commit) y recordatorios de gates pendientes re-inyectados tras SessionStart(compact) | [`hooks/post-compact-auto-loop.sh`](hooks/post-compact-auto-loop.sh) |
| 4 | **Lifecycle interceptors** | 5 tipos de hook event despachados a 7 scripts — cuatro hooks de recordatorio consultivos, un auto-formateador y dos guards bloqueantes (ediciones de rutas sensibles; un Codex dispatch mal lanzado) (SessionStart ejecuta además `scripts/namespace-hint.sh`): PreToolUse / PostToolUse / Stop / SessionStart / UserPromptSubmit | [`hooks/`](hooks/) (7 scripts) + [`hooks/hooks.json`](hooks/hooks.json) |
| 5 | **Preaprobación de permisos de herramientas** | El frontmatter `allowed-tools` enumera lo que se ejecuta sin preguntar; no bloquea otras herramientas — p. ej., `/ask` no preaprueba Edit/Write | 95 de 103 skills públicas declaran `allowed-tools` |
| 6 | **Defense-in-depth safety** | Los guards a nivel de git instalados siguen siendo duros — commit-msg-guard allí donde lo instaló `/codex-setup init` (el plugin de Claude con `/project-setup` no lo instala), y pre-push-gate sobre `/dev/tty` cuando se ha optado por él; pre-edit-guard sigue bloqueando las ediciones de rutas sensibles (un guard de seguridad, no enforcement de workflow — requiere `jq`; sin jq, el guard no se activa); el Stop hook recuerda — las capas que custodian acciones irreversibles conservaron sus dientes, la capa de review se volvió consultiva por diseño | [`scripts/pre-push-gate.sh`](scripts/pre-push-gate.sh) + [`scripts/commit-msg-guard.sh`](scripts/commit-msg-guard.sh) + [`hooks/stop-guard.sh`](hooks/stop-guard.sh) |
| 7 | **Generator-evaluator split** | Codex revisa lo que escribió Claude e investiga el repositorio por su cuenta — nunca recibe una conclusión que confirmar | [`rules/codex-invocation.md`](rules/codex-invocation.md) + [`rules/auto-loop.md`](rules/auto-loop.md) (Review Dispatch) |
| 8 | **Incremental progress tracking** | Disciplina de estancamiento basada en evidencia: tres rondas de revisión que no cierran ningún hallazgo — el modelo nombra lo que sigue abierto y `review-state.js loop` cuenta — disparan una clasificación estructurada más un ajuste acotado. El presupuesto de rondas por tier (por defecto 6 / 15 / 30, sobrescribible 3–50) queda como red de seguridad ante un bucle desbocado y ejecuta el mismo diagnóstico en su primer hit, con salidas humanas enumeradas | [`rules/auto-loop.md`](rules/auto-loop.md) (§ Stall Detection and Diagnosis; detalles en `skills/codex-code-review/references/loop-diagnostics.md`) |
| 9 | **Human-in-the-loop safety gates** | Aprobación por `AskUserQuestion` antes de cada push de `/push-ci` — obligatoria salvo que aplique Goal publish o Task publish (un push normal a una rama no protegida con sus comprobaciones superadas, para un goal que tú fijaste con la política `goal_publish: draft` adoptada, o para una tarea cuyo final elegiste como Draft PR), y toda la credencial cuando el hook `pre-push` opt-in no está instalado o no pregunta. Instalado, el hook pregunta por `/dev/tty` en dos casos: una rama protegida, y un push que reescribe un ref que otras personas pueden tener (la atestación unshared); un push non-fast-forward sin lease se rechaza antes de ambos | [`scripts/pre-push-gate.sh`](scripts/pre-push-gate.sh) + [`authorization-contract.md`](skills/push-ci/references/authorization-contract.md) |
| 10 | **Self-improvement loop** | Corrección → registrar lesson → promover a regla tras 3+ recurrencias | [`rules/self-improvement.md`](rules/self-improvement.md) |
| 11 | **Instruction residency** | Un núcleo de inicio medido — el Anchor Register, los gates, los tiers y un índice de contratos — con los procedimientos detallados en contratos que se leen cuando surge su situación; si la lectura falla, la acción gobernada se detiene ([Por qué v5](#por-qué-v5)) | [`residency-manifest.json`](docs/features/rules-residency/residency-manifest.json) + [`residency-budget.test.js`](test/rules/residency-budget.test.js) + [`CLAUDE.template.md`](CLAUDE.template.md) (§ Contract Triggers) |

Cada fila enlaza al código que la implementa, lo que hace el repositorio útil como objeto de estudio, no solo como herramienta.

## Arquitectura

Seis capas, cada una dueña de una responsabilidad:

| Capa | Posee |
|------|-------|
| **Skills** | Capacidades cargadas bajo demanda — los verbos (`/feature-dev`, `/codex-review-fast`, …) |
| **Modelo** | La ruta: agrupación, timing, escalado de la profundidad de review, desviaciones de tier Default |
| **Rules** | Contratos por tiers (Anchor / Default / Guidance): un núcleo pequeño cargado en cada sesión, reglas por ruta en los archivos que coinciden y procedimientos detallados en contratos que se leen bajo demanda ([Por qué v5](#por-qué-v5)) |
| **Hooks + estado** | Recordatorios + hechos `[AUTO_LOOP_STATE]`, notas de veredicto ligadas al digest, recuperación a través de la compactación |
| **Codex** | Review independiente — investiga el repositorio por su cuenta, nunca recibe una conclusión |
| **Scripts + agents** | Checks deterministas (precommit, guards) y subagentes aislados |

Para detalles avanzados de arquitectura (agentic control stack, arquitectura de contexto, modos de fallo del bucle de control, reglas de sandbox), consulta [docs/architecture.md](docs/architecture.md); `rules/auto-loop.md` y `rules/discretion.md` siguen siendo la fuente de verdad.

## Contribuir

PRs bienvenidos. Por favor:

1. Seguir las convenciones de naming existentes (kebab-case)
2. Incluir `When to Use` / `When NOT to Use` en skills
3. Agregar `disable-model-invocation: true` para operaciones peligrosas
4. Testear con Claude Code antes de enviar

## Licencia

MIT

## Star History

<a href="https://www.star-history.com/?repos=sd0xdev%2Fsd0x-harness&type=date&legend=top-left">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/image?repos=sd0xdev/sd0x-harness&type=date&theme=dark&legend=top-left" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/image?repos=sd0xdev/sd0x-harness&type=date&legend=top-left" />
   <img alt="Star History Chart" src="https://api.star-history.com/image?repos=sd0xdev/sd0x-harness&type=date&legend=top-left" />
 </picture>
</a>
