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
      el("a", { class: "tarjeta", href: "#/anime/" + anime.id },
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
    const atributos = { class: "capitulo", href: "#/anime/" + anime.id + "/" + cap.numero };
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

// Cuadro con el enlace de Drive de la calidad elegida
function cuadroDescarga(anime, cap, calidad) {
  const enlace = calidad === "4k" ? cap.drive4k : cap.drive1080;
  const nombre = calidad === "4k" ? "4K" : "1080p";

  return el("section", { class: "descarga" },
    el("h2", {}, nombre + " images"),
    el("p", {}, anime.titulo + " · " + anime.temporada + " · Episode " + cap.numero),
    enlace
      ? el("a", { class: "boton-drive", href: enlace, target: "_blank", rel: "noopener" },
          "Download from Google Drive")
      : el("p", { class: "vacio" }, "The link is not available yet.")
  );
}

// Pantalla 3: capitulo elegido, con los botones 1080p y 4K
function vistaCapitulo(anime, cap, calidad) {
  const base = "#/anime/" + anime.id + "/" + cap.numero;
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
        cuadroDescarga(anime, cap, calidad)
      )
    )
  );
}

// Pantalla 2: lista de capitulos de un anime
function vistaAnime(anime) {
  const rejilla = el("div", { class: "rejilla-capitulos" });
  for (const cap of anime.capitulos) {
    rejilla.append(
      el("a", { class: "tarjeta", href: "#/anime/" + anime.id + "/" + cap.numero },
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
  const [, seccion, id, numero, calidad] = location.hash.split("/");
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
