const contenido = document.getElementById("contenido");
const buscador = document.getElementById("buscador");

document.getElementById("logo").textContent = NOMBRE_SITIO;

// Crea un elemento HTML con sus atributos e hijos
function el(etiqueta, atributos = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(atributos)) {
    nodo.setAttribute(clave, valor);
  }
  nodo.append(...hijos);
  return nodo;
}

// Imagen de portada, o un cuadro de color si no hay imagen
function portada(ruta, texto, clase) {
  const respaldo = el("div", { class: clase + " sin-portada" }, texto);
  if (!ruta) return respaldo;
  const img = el("img", { class: clase, src: ruta, alt: texto, loading: "lazy" });
  img.addEventListener("error", () => img.replaceWith(respaldo));
  return img;
}

function cantidad(anime) {
  const n = anime.capitulos.length;
  return n + (n === 1 ? " episode" : " episodes");
}

// Pantalla 1: portadas de anime
function vistaInicio() {
  const filtro = buscador.value.trim().toLowerCase();
  const lista = ANIMES
    .filter((a) => a.titulo.toLowerCase().includes(filtro))
    .sort((a, b) => a.titulo.localeCompare(b.titulo));

  const rejilla = el("div", { class: "rejilla-anime" });
  for (const anime of lista) {
    rejilla.append(
      el("a", { class: "tarjeta", href: "#/anime/" + encodeURIComponent(anime.id) },
        portada(anime.portada, anime.titulo, "portada-anime"),
        el("strong", {}, anime.titulo),
        el("span", {}, anime.temporada + " · " + cantidad(anime))
      )
    );
  }

  contenido.replaceChildren(
    el("h1", { class: "titulo" }, "All anime"),
    lista.length ? rejilla : el("p", { class: "vacio" }, "No anime found.")
  );
}

// Panel lateral con la lista de capitulos
function panelCapitulos(anime, actual) {
  const lista = el("nav", { class: "lista-capitulos" });
  for (const cap of anime.capitulos) {
    const atributos = { class: "capitulo", href: "#/anime/" + encodeURIComponent(anime.id) + "/" + cap.numero };
    if (cap === actual) atributos["aria-current"] = "page";
    lista.append(
      el("a", atributos,
        portada(cap.portada, String(cap.numero), "miniatura"),
        el("span", {}, "Episode " + cap.numero)
      )
    );
  }

  return el("aside", { class: "panel" },
    el("a", { class: "volver", href: "#/" }, "‹ All anime"),
    el("div", { class: "ficha" },
      portada(anime.portada, anime.titulo.charAt(0), "portada-ficha"),
      el("div", {},
        el("h2", {}, anime.titulo),
        el("small", {}, cantidad(anime))
      )
    ),
    el("span", { class: "temporada" }, anime.temporada),
    lista
  );
}

// ---------- Galeria de imagenes desde una carpeta de Drive ----------

const cacheCarpetas = new Map(); // id de carpeta -> promesa con la lista de imagenes

// Saca el id de la carpeta desde el enlace de Drive que pegaste en datos.js
function idDeCarpeta(enlace) {
  const texto = (enlace || "").trim();
  const m = texto.match(/\/folders\/([\w-]+)/) || texto.match(/[?&]id=([\w-]+)/);
  if (m) return m[1];
  return /^[\w-]{10,}$/.test(texto) ? texto : "";
}

// Pide a Drive la lista de imagenes de la carpeta (en bloques de 1000)
function listarCarpeta(idCarpeta) {
  if (cacheCarpetas.has(idCarpeta)) return cacheCarpetas.get(idCarpeta);

  const promesa = (async () => {
    const archivos = [];
    let pagina = "";
    do {
      const params = new URLSearchParams({
        q: "'" + idCarpeta + "' in parents and mimeType contains 'image/' and trashed = false",
        fields: "nextPageToken,files(id,name)",
        orderBy: "name_natural",
        pageSize: "1000",
        key: CLAVE_API_DRIVE,
      });
      if (pagina) params.set("pageToken", pagina);

      const resp = await fetch("https://www.googleapis.com/drive/v3/files?" + params);
      if (!resp.ok) {
        let detalle = "";
        try { detalle = (await resp.json()).error.message; } catch (e) { /* sin detalle */ }
        const error = new Error(detalle);
        error.estado = resp.status;
        throw error;
      }
      const datos = await resp.json();
      archivos.push(...datos.files);
      pagina = datos.nextPageToken || "";
    } while (pagina);
    return archivos;
  })();

  cacheCarpetas.set(idCarpeta, promesa);
  promesa.catch(() => cacheCarpetas.delete(idCarpeta)); // si falla, se puede reintentar
  return promesa;
}

const urlMiniatura = (id, intento) =>
  "https://drive.google.com/thumbnail?id=" + id + "&sz=w400" + (intento ? "&r=" + intento : "");

const urlGrande = (id, calidad) =>
  "https://drive.google.com/thumbnail?id=" + id + "&sz=" + (calidad === "4k" ? "w2560" : "w1920");

const urlArchivo = (id) => "https://drive.google.com/file/d/" + id + "/view";

// Miniatura de la cuadricula; si Drive la rechaza, se reintenta un par de veces
function miniatura(archivo) {
  const img = el("img", { alt: archivo.name, loading: "lazy", decoding: "async" });
  let intento = 0;
  img.addEventListener("error", () => {
    if (intento < 2) {
      intento++;
      setTimeout(() => { img.src = urlMiniatura(archivo.id, intento); }, 1500 * intento);
    } else {
      img.classList.add("fallida");
    }
  });
  img.src = urlMiniatura(archivo.id, 0);
  return img;
}

// Vista ampliada con flechas, teclado, deslizar en el celular y Esc para cerrar
function abrirVisor(archivos, indice, calidad, disparador) {
  let actual = indice;
  const img = el("img", { class: "visor-img", alt: "" });
  const contador = el("span", { class: "visor-contador" });
  const nombre = el("span", { class: "visor-nombre" });
  const error = el("p", { class: "visor-error" }, "Could not load this image. Try opening it in Drive.");
  const enlaceDrive = el("a", { class: "visor-enlace", target: "_blank", rel: "noopener" }, "Open in Drive");
  const cerrar = el("button", { class: "visor-cerrar", type: "button", "aria-label": "Close" }, "✕");
  const anterior = el("button", { class: "visor-flecha izq", type: "button", "aria-label": "Previous image" }, "‹");
  const siguiente = el("button", { class: "visor-flecha der", type: "button", "aria-label": "Next image" }, "›");
  const visor = el("div", { class: "visor", role: "dialog", "aria-modal": "true", "aria-label": "Image viewer" },
    el("div", { class: "visor-barra" }, contador, nombre, cerrar),
    el("div", { class: "visor-centro" }, anterior, img, siguiente, error),
    el("div", { class: "visor-pie" }, enlaceDrive)
  );

  img.addEventListener("load", () => visor.classList.remove("cargando", "con-error"));
  img.addEventListener("error", () => { visor.classList.remove("cargando"); visor.classList.add("con-error"); });

  function ir(n) {
    actual = (n + archivos.length) % archivos.length;
    const archivo = archivos[actual];
    visor.classList.add("cargando");
    visor.classList.remove("con-error");
    img.alt = archivo.name;
    img.src = urlGrande(archivo.id, calidad);
    contador.textContent = (actual + 1) + " / " + archivos.length;
    nombre.textContent = archivo.name;
    enlaceDrive.href = urlArchivo(archivo.id);
    // precarga la siguiente para que el cambio sea rapido
    new Image().src = urlGrande(archivos[(actual + 1) % archivos.length].id, calidad);
  }

  function cerrarVisor() {
    document.removeEventListener("keydown", teclas);
    window.removeEventListener("hashchange", cerrarVisor);
    document.body.style.overflow = "";
    visor.remove();
    if (disparador && disparador.isConnected) disparador.focus();
  }

  function teclas(e) {
    if (e.key === "Escape") cerrarVisor();
    else if (e.key === "ArrowLeft") ir(actual - 1);
    else if (e.key === "ArrowRight") ir(actual + 1);
    else if (e.key === "Tab") {
      // mantiene el foco dentro del visor
      const orden = [cerrar, anterior, siguiente, enlaceDrive];
      const i = orden.indexOf(document.activeElement);
      const destino = orden[(i + (e.shiftKey ? -1 : 1) + orden.length) % orden.length];
      e.preventDefault();
      destino.focus();
    }
  }

  let inicioX = null;
  visor.addEventListener("touchstart", (e) => { inicioX = e.touches[0].clientX; }, { passive: true });
  visor.addEventListener("touchend", (e) => {
    if (inicioX === null) return;
    const dx = e.changedTouches[0].clientX - inicioX;
    inicioX = null;
    if (Math.abs(dx) > 50) ir(actual + (dx < 0 ? 1 : -1));
  });

  cerrar.addEventListener("click", cerrarVisor);
  anterior.addEventListener("click", () => ir(actual - 1));
  siguiente.addEventListener("click", () => ir(actual + 1));
  visor.addEventListener("click", (e) => {
    if (e.target === visor || e.target.classList.contains("visor-centro")) cerrarVisor();
  });
  document.addEventListener("keydown", teclas);
  window.addEventListener("hashchange", cerrarVisor);

  document.body.style.overflow = "hidden";
  document.body.append(visor);
  ir(actual);
  cerrar.focus();
}

// Mensaje claro segun lo que respondio Drive
function mensajeError(error) {
  if (error.estado === 404) {
    return "The folder was not found. It may be private or the link is wrong.";
  }
  if (error.estado === 400 || error.estado === 403) {
    return "Drive refused the request. The API key may be wrong or restricted for this website.";
  }
  if (error.estado === 429) {
    return "Too many requests right now. Please try again in a few minutes.";
  }
  return "Could not load the images. Check your connection and try again.";
}

// Cuadro con la galeria de la calidad elegida
function seccionGaleria(anime, cap, calidad) {
  const enlace = calidad === "4k" ? cap.drive4k : cap.drive1080;
  const nombre = calidad === "4k" ? "4K" : "1080p";
  const info = el("p", {}, anime.titulo + " · " + anime.temporada + " · Episode " + cap.numero);
  const cuerpo = el("div", { class: "galeria-cuerpo" });
  const cabecera = el("div", { class: "galeria-cabecera" },
    el("div", {}, el("h2", {}, nombre + " images"), info)
  );
  const seccion = el("section", { class: "galeria" }, cabecera, cuerpo);
  const aviso = (texto, clase) => cuerpo.replaceChildren(el("p", { class: clase || "vacio", role: "status" }, texto));

  if (!enlace) {
    aviso("The link is not available yet.");
    return seccion;
  }
  cabecera.append(
    el("a", { class: "boton-drive", href: enlace, target: "_blank", rel: "noopener" }, "Download folder")
  );

  const idCarpeta = idDeCarpeta(enlace);
  if (!idCarpeta) {
    aviso("The folder link is not valid.", "vacio error");
    return seccion;
  }
  if (!CLAVE_API_DRIVE) {
    aviso("The previews are not set up yet. You can still download the folder.", "vacio error");
    return seccion;
  }

  aviso("Loading images...");
  listarCarpeta(idCarpeta)
    .then((archivos) => {
      if (!archivos.length) {
        aviso("This folder has no images yet.");
        return;
      }
      info.textContent += " · " + archivos.length + (archivos.length === 1 ? " image" : " images");

      const rejilla = el("div", { class: "rejilla-imagenes" });
      archivos.forEach((archivo, i) => {
        const boton = el("button", { class: "imagen", type: "button", "aria-label": "Open " + archivo.name },
          miniatura(archivo));
        boton.addEventListener("click", () => abrirVisor(archivos, i, calidad, boton));
        rejilla.append(boton);
      });
      cuerpo.replaceChildren(rejilla);
    })
    .catch((error) => {
      cuerpo.replaceChildren(
        el("p", { class: "vacio error", role: "alert" }, mensajeError(error)),
        el("small", { class: "detalle" }, "Details: " + (error.estado || "network") + (error.message ? " – " + error.message : ""))
      );
    });

  return seccion;
}

// Pantalla 3: capitulo elegido, con los botones 1080p y 4K
function vistaCapitulo(anime, cap, calidad) {
  const base = "#/anime/" + encodeURIComponent(anime.id) + "/" + cap.numero;
  const boton = (valor, texto) => {
    const atributos = { href: base + "/" + valor };
    if (valor === calidad) atributos["aria-current"] = "true";
    return el("a", atributos, texto);
  };

  contenido.replaceChildren(
    el("div", { class: "dos-columnas" },
      panelCapitulos(anime, cap),
      el("div", {},
        el("h1", { class: "titulo" }, "Episode " + cap.numero),
        el("div", { class: "calidades" }, boton("1080", "1080p"), boton("4k", "4K")),
        seccionGaleria(anime, cap, calidad)
      )
    )
  );
}

// Pantalla 2: lista de capitulos de un anime
function vistaAnime(anime) {
  const rejilla = el("div", { class: "rejilla-capitulos" });
  for (const cap of anime.capitulos) {
    rejilla.append(
      el("a", { class: "tarjeta", href: "#/anime/" + encodeURIComponent(anime.id) + "/" + cap.numero },
        portada(cap.portada, String(cap.numero), "portada-capitulo"),
        el("strong", {}, "Episode " + cap.numero)
      )
    );
  }

  contenido.replaceChildren(
    el("a", { class: "volver", href: "#/" }, "‹ All anime"),
    el("h1", { class: "titulo" }, anime.titulo),
    el("p", { class: "subtitulo" }, anime.temporada + " · " + cantidad(anime)),
    rejilla
  );
}

// Decide que pantalla mostrar segun la direccion
function mostrar() {
  const [, seccion, idCodificado, numero, calidad] = location.hash.split("/");
  let id = idCodificado;
  try { id = decodeURIComponent(idCodificado || ""); } catch (e) { /* direccion mal escrita */ }
  const anime = seccion === "anime" && ANIMES.find((a) => a.id === id);
  const cap = anime && anime.capitulos.find((c) => String(c.numero) === numero);

  if (cap) vistaCapitulo(anime, cap, calidad === "4k" ? "4k" : "1080");
  else if (anime) vistaAnime(anime);
  else vistaInicio();
}

buscador.addEventListener("input", () => {
  if (location.hash && location.hash !== "#/") location.hash = "#/";
  else vistaInicio();
});

window.addEventListener("hashchange", () => {
  mostrar();
  window.scrollTo(0, 0);
});

mostrar();
